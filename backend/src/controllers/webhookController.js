const { isWebhookConfigured, verifyWebhookSignature, handleWebhookEvent } = require('../services/razorpayWebhookService');

// POST /api/payment/webhook — Razorpay calls this on payment events.
// This route is mounted with express.raw() (see app.js), so req.body
// is the raw Buffer Razorpay signed. Always answer 200 quickly after
// a verified event; Razorpay retries deliveries that get no 200.
async function handleWebhook(req, res) {
  if (!isWebhookConfigured()) {
    return res.status(503).json({
      success: false,
      message: 'Razorpay webhook is not configured. Set RAZORPAY_WEBHOOK_SECRET in backend/.env.',
    });
  }
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.body;
  if (!verifyWebhookSignature(rawBody, signature)) {
    return res.status(401).json({ success: false, message: 'Invalid webhook signature.' });
  }
  let event;
  try {
    event = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return res.status(400).json({ success: false, message: 'Invalid webhook payload.' });
  }
  try {
    const result = await handleWebhookEvent(event);
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Webhook handling failed:', err.message);
    res.status(500).json({ success: false, message: 'Webhook handling failed.' });
  }
}

module.exports = { handleWebhook };
