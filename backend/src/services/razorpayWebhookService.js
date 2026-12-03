// Razorpay webhook handling — the server-side source of truth for
// payment outcomes. The frontend checkout result is never trusted on
// its own: Razorpay also calls this endpoint, and only a verified
// webhook event (or a verified /payment/verify signature) changes a
// registration's payment status.
//
// Security: every request must carry a valid x-razorpay-signature
// header — HMAC-SHA256 of the RAW request body with
// RAZORPAY_WEBHOOK_SECRET. The raw body is required, so this route is
// mounted with express.raw() before the JSON middleware (see app.js).
//
// Idempotency: Razorpay may deliver the same event more than once.
// Handlers only act on a real status transition (pending/failed ->
// paid, pending -> failed, paid -> refunded), and every WhatsApp
// message is claimed once per (registration, template, payment id),
// so a re-delivered event is a harmless no-op.
const crypto = require('crypto');
const registrationService = require('./registrationService');
const whatsappService = require('./whatsappService');

const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';

function isWebhookConfigured() {
  return Boolean(WEBHOOK_SECRET);
}

// Verify the x-razorpay-signature header against the raw body bytes.
function verifyWebhookSignature(rawBody, signature) {
  if (!WEBHOOK_SECRET || !signature || !rawBody) return false;
  const expected = crypto.createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex');
  const a = Buffer.from(String(signature));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function handlePaymentCaptured(entity) {
  const orderId = entity.order_id;
  const paymentId = entity.id;
  const registration = await registrationService.getRegistrationByOrderId(orderId);
  if (!registration) {
    console.warn(`Webhook payment.captured: no registration for order ${orderId}, payment ${paymentId}.`);
    return { handled: false, reason: 'registration-not-found' };
  }
  if (registration.paymentStatus === 'paid') {
    return { handled: false, reason: 'already-paid' };
  }
  const updated = await registrationService.updatePaymentStatus(registration.id, 'paid', paymentId);
  await whatsappService.sendPaymentConfirmed(updated || registration).catch(() => {});
  return { handled: true, registrationId: registration.id };
}

async function handlePaymentFailed(entity) {
  const orderId = entity.order_id;
  const paymentId = entity.id;
  const registration = await registrationService.getRegistrationByOrderId(orderId);
  if (!registration) {
    console.warn(`Webhook payment.failed: no registration for order ${orderId}, payment ${paymentId}.`);
    return { handled: false, reason: 'registration-not-found' };
  }
  if (registration.paymentStatus !== 'pending') {
    return { handled: false, reason: `already-${registration.paymentStatus}` };
  }
  const updated = await registrationService.updatePaymentStatus(registration.id, 'failed', paymentId);
  await whatsappService.sendPaymentFailed(updated || registration, paymentId).catch(() => {});
  return { handled: true, registrationId: registration.id };
}

async function handleRefund(entity) {
  const paymentId = entity.payment_id;
  const registration = await registrationService.getRegistrationByPaymentId(paymentId);
  if (!registration) {
    console.warn(`Webhook refund: no registration for payment ${paymentId}.`);
    return { handled: false, reason: 'registration-not-found' };
  }
  if (registration.paymentStatus === 'refunded') {
    return { handled: false, reason: 'already-refunded' };
  }
  const updated = await registrationService.updatePaymentStatus(registration.id, 'refunded', paymentId);
  await whatsappService.sendRefundNotification(updated || registration, paymentId).catch(() => {});
  return { handled: true, registrationId: registration.id };
}

// Route an already-parsed, signature-verified webhook event.
// Returns a short summary; unknown events are acknowledged and ignored.
async function handleWebhookEvent(event) {
  const name = event?.event;
  const entity = event?.payload?.payment?.entity || event?.payload?.refund?.entity;
  if (!name || !entity) return { handled: false, reason: 'unknown-event' };
  switch (name) {
    case 'payment.captured':
      return handlePaymentCaptured(entity);
    case 'payment.failed':
      return handlePaymentFailed(entity);
    case 'refund.created':
    case 'refund.processed':
      return handleRefund(entity);
    default:
      return { handled: false, reason: 'ignored-event' };
  }
}

module.exports = { isWebhookConfigured, verifyWebhookSignature, handleWebhookEvent };
