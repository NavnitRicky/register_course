// Razorpay payments for the ₹21 masterclass registration.
//
// Only the backend ever sees the Key Secret. The frontend gets the
// Key ID (publishable) from GET /api/payment/key and opens the
// Razorpay Checkout with an order created here. After payment,
// Checkout returns a signature which is verified here with HMAC-SHA256
// — never trust the frontend's word that a payment succeeded.
//
// Env (backend/.env, never in git, never in chat):
//   RAZORPAY_KEY_ID     — starts with rzp_test_ (test mode) or rzp_live_
//   RAZORPAY_KEY_SECRET — the secret key from the Razorpay dashboard
// Use TEST keys first. Only switch to live keys when you are ready to
// take real payments.
const crypto = require('crypto');
const Razorpay = require('razorpay');
const { COURSES } = require('./registrationService');

const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

function isRazorpayConfigured() {
  return Boolean(KEY_ID && KEY_SECRET);
}

function requireRazorpay() {
  if (!isRazorpayConfigured()) {
    throw new Error(
      'Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env — see backend/.env.example.'
    );
  }
  return new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET });
}

// Create a Razorpay order for one registration. Amount is in paise
// (₹21 = 2100, ₹29 = 2900) — taken from the registration's own course.
async function createOrder(registration) {
  const razorpay = requireRazorpay();
  const course = COURSES[registration.courseId];
  if (!course) throw new Error('Unknown course for this registration.');
  try {
    const order = await razorpay.orders.create({
      amount: course.price * 100,
      currency: course.currency,
      receipt: `reg_${registration.id.slice(0, 8)}_${Date.now()}`,
      notes: {
        registration_id: registration.id,
        course: course.id,
        name: registration.name,
        email: registration.email,
      },
    });
    return { orderId: order.id, amount: order.amount, currency: order.currency };
  } catch (err) {
    const detail = err?.error?.description || err?.message || 'check your Razorpay keys';
    const error = new Error(`Razorpay order failed: ${detail}`);
    error.status = err?.statusCode || 500;
    throw error;
  }
}

// Verify the signature Razorpay Checkout returns after payment.
// Returns true only when the signature matches the secret.
function verifySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return false;
  requireRazorpay();
  const expected = crypto
    .createHmac('sha256', KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');
  return expected === razorpay_signature;
}

module.exports = { isRazorpayConfigured, KEY_ID, createOrder, verifySignature };
