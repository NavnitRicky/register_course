const { isRazorpayConfigured, KEY_ID, createOrder, verifySignature } = require('../services/paymentService');
const registrationService = require('../services/registrationService');
const whatsappService = require('../services/whatsappService');

// GET /api/payment/key — the Key ID is publishable; the frontend needs
// it to open Razorpay Checkout. The secret never leaves the server.
function getKey(req, res) {
  if (!isRazorpayConfigured()) {
    return res.json({ success: true, configured: false, keyId: null });
  }
  res.json({ success: true, configured: true, keyId: KEY_ID });
}

// POST /api/payment/order — body { registrationId }.
// Creates the ₹29 Razorpay order for that registration.
async function createPaymentOrder(req, res, next) {
  try {
    const { registrationId } = req.body || {};
    if (!registrationId) {
      const err = new Error('registrationId is required.');
      err.status = 400;
      throw err;
    }
    const registration = await registrationService.getRegistrationById(registrationId);
    if (!registration) {
      const err = new Error('Registration not found.');
      err.status = 404;
      throw err;
    }
    if (registration.paymentStatus === 'paid') {
      const err = new Error('This registration is already paid.');
      err.status = 409;
      throw err;
    }
    const order = await createOrder(registration);
    // The webhook later finds this registration through the order id.
    await registrationService.setRazorpayOrderId(registration.id, order.orderId).catch(() => {});
    res.json({ success: true, ...order });
  } catch (err) {
    next(err);
  }
}

// POST /api/payment/verify — body { registrationId, razorpay_order_id,
// razorpay_payment_id, razorpay_signature }. Verifies the signature
// with the secret; only then marks the registration as paid.
async function verifyPayment(req, res, next) {
  try {
    const { registrationId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!registrationId || !verifySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature })) {
      const err = new Error('Payment verification failed.');
      err.status = 400;
      throw err;
    }
    const before = await registrationService.getRegistrationById(registrationId);
    if (!before) {
      const err = new Error('Registration not found.');
      err.status = 404;
      throw err;
    }
    const wasPaid = before.paymentStatus === 'paid';
    const updated = await registrationService.updatePaymentStatus(registrationId, 'paid', razorpay_payment_id);
    if (!updated) {
      const err = new Error('Registration not found.');
      err.status = 404;
      throw err;
    }
    // Template 2 — registration confirmed. Only on the real transition
    // to paid, so a duplicate verify never sends the message twice.
    // Awaited, but never fatal to the payment response.
    if (!wasPaid) {
      await whatsappService.sendPaymentConfirmed(updated).catch(() => {});
    }
    res.json({ success: true, registration: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = { getKey, createPaymentOrder, verifyPayment };
