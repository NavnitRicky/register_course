// Automated WhatsApp notifications via the WhatsApp Business Cloud API.
//
// Sending is strictly opt-in and strictly template-based:
//  - A message is only sent when the registration has whatsappConsent.
//  - Every message uses an APPROVED template created in Meta Business
//    Manager. The template NAMES below must match the approved names
//    exactly (override them with env vars if yours differ). The full
//    template text lives in Meta; this file only sends the template name
//    and its {{1}}, {{2}} ... parameters.
//  - Nothing is ever faked: when the API is not configured, sends are
//    logged as 'skipped' and the registration/payment flow continues.
//
// Env (backend/.env, never in git, never in chat):
//   WHATSAPP_ACCESS_TOKEN      — permanent token (Meta app → System User)
//   WHATSAPP_PHONE_NUMBER_ID   — the WhatsApp Business phone number id
//   WHATSAPP_BUSINESS_ACCOUNT_ID — the WhatsApp Business account id (docs)
//   WHATSAPP_API_VERSION       — e.g. v21.0 (default)
//   WHATSAPP_TEMPLATE_PAYMENT_PENDING   — default registration_payment_pending
//   WHATSAPP_TEMPLATE_PAYMENT_CONFIRMED — default registration_confirmed
//   WHATSAPP_TEMPLATE_PAYMENT_FAILED    — default payment_failed
//   WHATSAPP_TEMPLATE_REMINDER          — default masterclass_reminder
//   WHATSAPP_TEMPLATE_REFUND            — default payment_refunded
//   MASTERCLASS_DATE           — e.g. 2026-12-06 (YYYY-MM-DD)
//   MASTERCLASS_TIME           — e.g. 03:00 PM
//   WHATSAPP_COMMUNITY_LINK    — WhatsApp community/group invite link
//   MASTERCLASS_MEETING_LINK   — live class joining link
//   SITE_URL                   — public site URL, default https://registercourse.vercel.app
const registrationService = require('./registrationService');
const { claimMessage, recordResult } = require('./whatsappLogService');

const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || '';
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
const API_VERSION = process.env.WHATSAPP_API_VERSION || 'v21.0';
const SITE_URL = (process.env.SITE_URL || 'https://registercourse.vercel.app').replace(/\/$/, '');

const TEMPLATE_NAMES = {
  paymentPending: process.env.WHATSAPP_TEMPLATE_PAYMENT_PENDING || 'registration_payment_pending',
  paymentConfirmed: process.env.WHATSAPP_TEMPLATE_PAYMENT_CONFIRMED || 'registration_confirmed',
  paymentFailed: process.env.WHATSAPP_TEMPLATE_PAYMENT_FAILED || 'payment_failed',
  reminder: process.env.WHATSAPP_TEMPLATE_REMINDER || 'masterclass_reminder',
  refund: process.env.WHATSAPP_TEMPLATE_REFUND || 'payment_refunded',
};

function isWhatsAppConfigured() {
  return Boolean(ACCESS_TOKEN && PHONE_NUMBER_ID);
}

// Masterclass schedule, from env. Until the date is set, reminders
// cannot run and confirmation messages say "To be announced".
function getMasterclassDetails() {
  const date = (process.env.MASTERCLASS_DATE || '').trim();
  const time = (process.env.MASTERCLASS_TIME || '').trim();
  let dateDisplay = 'To be announced';
  if (date) {
    const parsed = new Date(`${date}T00:00:00+05:30`);
    if (!Number.isNaN(parsed.getTime())) {
      dateDisplay = parsed.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      });
    } else {
      dateDisplay = date;
    }
  }
  return {
    date,
    time: time || 'To be announced',
    dateDisplay,
    communityLink: (process.env.WHATSAPP_COMMUNITY_LINK || '').trim(),
    meetingLink: (process.env.MASTERCLASS_MEETING_LINK || '').trim(),
    siteUrl: SITE_URL,
  };
}

function toParams(values) {
  return values.map((text) => ({ type: 'text', text: String(text ?? '') }));
}

async function postToWhatsApp(payload) {
  const url = `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail =
      data?.error?.message || data?.error?.code || `WhatsApp API error (${res.status})`;
    const err = new Error(detail);
    err.status = res.status;
    err.retryable = res.status >= 500 || res.status === 429;
    throw err;
  }
  return data;
}

// Core sender: claim the message (duplicate protection), then send the
// approved template. Returns { sent, reason, messageId, error }.
// Never throws for a failed send — failures are logged and returned, so
// a WhatsApp outage can never break a registration or a payment.
async function sendTemplateMessage(registration, templateKey, eventKey, parameters, statusKey) {
  const template = TEMPLATE_NAMES[templateKey];
  const key = statusKey || templateKey;
  const fail = async (reason, error) => {
    await recordResult({
      registrationId: registration.id,
      template,
      eventKey,
      status: 'failed',
      error: error || reason,
    }).catch(() => {});
    await registrationService
      .updateWhatsappStatus(registration.id, key, {
        status: 'failed',
        error: error || reason,
        sentAt: new Date().toISOString(),
      })
      .catch(() => {});
    return { sent: false, reason, error: error || reason };
  };

  if (!registration.whatsappNumber) {
    return fail('no-whatsapp-number');
  }

  // Claim first: it creates the log row, so even a skipped attempt
  // (no consent / WhatsApp not configured) is recorded. A previous
  // 'sent' row blocks a duplicate; 'failed' / 'skipped' rows can be
  // claimed again, which is the retry path.
  const claim = await claimMessage({
    registrationId: registration.id,
    template,
    eventKey,
    to: registration.whatsappNumber,
  }).catch(() => ({ claimed: true }));
  if (!claim.claimed) return { sent: false, reason: claim.reason || 'already-sent' };

  if (!registration.whatsappConsent) {
    await recordResult({
      registrationId: registration.id,
      template,
      eventKey,
      status: 'skipped',
      error: 'no-consent',
    }).catch(() => {});
    await registrationService
      .updateWhatsappStatus(registration.id, key, {
        status: 'skipped',
        error: 'no-consent',
        sentAt: new Date().toISOString(),
      })
      .catch(() => {});
    return { sent: false, reason: 'no-consent' };
  }
  if (!isWhatsAppConfigured()) {
    await recordResult({
      registrationId: registration.id,
      template,
      eventKey,
      status: 'skipped',
      error: 'whatsapp-not-configured',
    }).catch(() => {});
    await registrationService
      .updateWhatsappStatus(registration.id, key, {
        status: 'skipped',
        error: 'whatsapp-not-configured',
        sentAt: new Date().toISOString(),
      })
      .catch(() => {});
    return { sent: false, reason: 'whatsapp-not-configured' };
  }

  const payload = {
    messaging_product: 'whatsapp',
    to: registration.whatsappNumber,
    type: 'template',
    template: {
      name: template,
      language: { code: 'en' },
      components: [{ type: 'body', parameters: toParams(parameters) }],
    },
  };

  // Retry once on transient errors (network / 5xx / rate limit), after
  // a short pause. A 4xx (e.g. template not approved) fails at once.
  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const data = await postToWhatsApp(payload);
      const messageId = data?.messages?.[0]?.id || null;
      await recordResult({
        registrationId: registration.id,
        template,
        eventKey,
        status: 'sent',
        messageId,
      }).catch(() => {});
      await registrationService
        .updateWhatsappStatus(registration.id, key, {
          status: 'sent',
          messageId,
          sentAt: new Date().toISOString(),
        })
        .catch(() => {});
      return { sent: true, messageId };
    } catch (err) {
      lastError = err;
      if (err.retryable && attempt === 1) {
        await new Promise((r) => setTimeout(r, 2000));
        continue;
      }
      break;
    }
  }
  return fail('send-failed', lastError?.message || 'WhatsApp send failed');
}

// Template 1 — payment pending, right after registration is saved.
// eventKey is the Razorpay order id when known, else the registration id.
async function sendPaymentPending(registration) {
  const details = getMasterclassDetails();
  return sendTemplateMessage(registration, 'paymentPending', registration.razorpayOrderId || registration.id, [
    registration.name,
    details.siteUrl,
  ]);
}

// Template 2 — payment successful / registration confirmed.
// Sent only on the pending/failed -> paid transition (callers check).
async function sendPaymentConfirmed(registration) {
  const details = getMasterclassDetails();
  return sendTemplateMessage(
    registration,
    'paymentConfirmed',
    registration.razorpayPaymentId || registration.id,
    [
      registration.name,
      details.dateDisplay,
      details.time,
      details.communityLink || details.siteUrl,
    ]
  );
}

// Template 3 — payment failed. eventKey is the failed payment id, so
// each failed attempt can notify once without duplicates.
async function sendPaymentFailed(registration, paymentId) {
  const details = getMasterclassDetails();
  return sendTemplateMessage(registration, 'paymentFailed', paymentId || registration.id, [
    registration.name,
    details.siteUrl,
  ]);
}

// Template 4 — masterclass reminder. `which` is '24h' or '1h'; each
// sends once per registration (eventKey = which) and is tracked under
// its own key (reminder24h / reminder1h) on the registration.
async function sendReminder(registration, which) {
  const details = getMasterclassDetails();
  return sendTemplateMessage(
    registration,
    'reminder',
    which,
    [registration.name, details.dateDisplay, details.time, details.meetingLink || details.siteUrl],
    which === '24h' ? 'reminder24h' : 'reminder1h'
  );
}

// Refund notification — sent when a refund is confirmed for a paid
// registration. Uses its own approved template.
async function sendRefundNotification(registration, paymentId) {
  return sendTemplateMessage(registration, 'refund', `refund-${paymentId || registration.id}`, [
    registration.name,
    '₹29',
  ]);
}

module.exports = {
  isWhatsAppConfigured,
  getMasterclassDetails,
  TEMPLATE_NAMES,
  sendPaymentPending,
  sendPaymentConfirmed,
  sendPaymentFailed,
  sendReminder,
  sendRefundNotification,
};
