import { useEffect, useState } from 'react';
import {
  checkBackendHealth,
  registerStudent,
  getPaymentKey,
  createPaymentOrder,
  verifyPayment,
} from '../services/apiService.js';

const LEARN_ITEMS = [
  'Learn how to create AI Horror Stories from scratch.',
  'Generate cinematic Horror Images using AI.',
  'Convert AI Images into engaging Horror Videos.',
  'Create realistic AI Voiceovers for Horror content.',
  'Edit complete Horror Videos using AI tools.',
  'Publish faceless Horror content on YouTube & Instagram.',
  'Discover multiple monetization methods for Horror content.',
  'Learn the complete AI Horror content workflow.',
  'Build a faceless Horror content channel without showing your face.',
  'Perfect for beginners — No camera, no actors, no editing experience required.',
];

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidWhatsapp(number) {
  const digits = number.replace(/\D/g, '').replace(/^(91|0)/, '');
  return /^[6-9]\d{9}$/.test(digits);
}

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [registered, setRegistered] = useState(null);
  // Payment: null (not started) | 'opening' | 'paid' | 'cancelled' | 'unavailable'
  const [paymentState, setPaymentState] = useState(null);
  const [paymentId, setPaymentId] = useState('');
  const [backendOnline, setBackendOnline] = useState(true);

  useEffect(() => {
    checkBackendHealth().then(setBackendOnline);
  }, []);

  // Load Razorpay Checkout.js once, from Razorpay's own CDN.
  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  // After a registration is saved, open the ₹21 Razorpay checkout.
  // If Razorpay is not configured on the backend, the registration
  // still stands and the page falls back to the payment-link note.
  const startPayment = async (registration) => {
    try {
      setPaymentState('opening');
      const { configured, keyId } = await getPaymentKey();
      if (!configured || !keyId) {
        setPaymentState('unavailable');
        return;
      }
      const order = await createPaymentOrder(registration.id);
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setPaymentState('unavailable');
        return;
      }
      const options = {
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'The Creator Hub',
        description: 'The Complete AI Horror Content Masterclass',
        order_id: order.orderId,
        prefill: {
          name: registration.name,
          email: registration.email,
          contact: registration.whatsapp.replace('+', ''),
        },
        theme: { color: '#1d4ed8' },
        handler: async (response) => {
          try {
            const updated = await verifyPayment({
              registrationId: registration.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setRegistered(updated);
            setPaymentId(response.razorpay_payment_id);
            setPaymentState('paid');
          } catch (err) {
            setSubmitError(err.message || 'Payment verification failed. Contact support@thecreatorhub.team with your payment ID.');
            setPaymentState('cancelled');
          }
        },
        modal: {
          ondismiss: () => setPaymentState('cancelled'),
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', () => setPaymentState('cancelled'));
      rzp.open();
    } catch (err) {
      setSubmitError(err.message || 'Could not start the payment. Your registration is saved — try paying again below.');
      setPaymentState('cancelled');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (name.trim().length < 2) nextErrors.name = 'Please enter your name.';
    if (!isValidEmail(email)) nextErrors.email = 'Please enter a valid email address.';
    if (!isValidWhatsapp(whatsapp)) nextErrors.whatsapp = 'Please enter a valid 10-digit WhatsApp number.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const saved = await registerStudent({ name: name.trim(), email: email.trim(), whatsapp });
      setRegistered(saved);
      // Registration saved — now take the ₹21 payment via Razorpay.
      await startPayment(saved);
    } catch (err) {
      setSubmitError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page">
      {!backendOnline && (
        <p className="offline-banner">
          Backend is offline — registrations will not save until it runs. In a terminal run{' '}
          <b>npm run dev:backend</b>, wait for “Server is listening on port 5002”, then refresh this page.
        </p>
      )}

      <div className="card">
        <div className="grid">
          {/* Left: title, mentor, registration form */}
          <section className="left">
            <h1>THE COMPLETE AI HORROR CONTENT MASTERCLASS</h1>
            <p className="price-line">
              Register Now @ ₹21 <span aria-hidden="true">🚀</span>
            </p>

            <div className="mentor">
              <div className="mentor-logo" aria-hidden="true">TCH</div>
              <div>
                <p className="mentor-name">Rohit Bamola</p>
                <p className="mentor-bio">
                  AI Mentor | Founder of The Creator Hub | AI Tools Expert | Learn AI from Scratch
                </p>
              </div>
            </div>

            {registered ? (
              <div className="success" role="status">
                <p className="success-title">✅ You&apos;re registered!</p>
                <p>
                  Thanks <b>{registered.name}</b> — your seat for the masterclass on{' '}
                  <b>06 December (Sunday), 03 PM</b> is booked.
                </p>
                <p className="success-details">
                  Confirmation will come to {registered.email} and WhatsApp updates to{' '}
                  {registered.whatsapp}.
                </p>
                {paymentState === 'paid' && (
                  <p className="paid-box">
                    💳 Payment successful — ₹21 paid.
                    {paymentId && (
                      <>
                        {' '}
                        Payment ID: <span className="mono">{paymentId}</span>
                      </>
                    )}
                  </p>
                )}
                {paymentState === 'opening' && (
                  <p className="paid-box">Opening the secure payment checkout…</p>
                )}
                {paymentState === 'cancelled' && (
                  <div className="cancel-box">
                    <p>Payment not completed — your seat is reserved but not confirmed.</p>
                    <button
                      type="button"
                      className="register-button"
                      onClick={() => startPayment(registered)}
                    >
                      Pay ₹21 now
                    </button>
                  </div>
                )}
                {paymentState === 'unavailable' && (
                  <p className="success-details">
                    Payment checkout is not set up yet — the creator will share the ₹21 payment
                    link on your WhatsApp.
                  </p>
                )}
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    setRegistered(null);
                    setPaymentState(null);
                    setPaymentId('');
                    setName('');
                    setEmail('');
                    setWhatsapp('');
                  }}
                >
                  Register another person
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <label htmlFor="name">
                  Name <span className="required">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder=""
                />
                {errors.name && <p className="field-error">{errors.name}</p>}

                <label htmlFor="email">
                  Email <span className="required">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder=""
                />
                {errors.email && <p className="field-error">{errors.email}</p>}

                <label htmlFor="whatsapp">
                  Whatsapp Number <span className="required">*</span>
                </label>
                <div className="phone-input">
                  <span className="phone-prefix" aria-hidden="true">🇮🇳 +91</span>
                  <input
                    id="whatsapp"
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    autoComplete="tel"
                    placeholder="98765 43210"
                  />
                </div>
                {errors.whatsapp && <p className="field-error">{errors.whatsapp}</p>}
                <p className="whatsapp-note">
                  You will get updates on your <span className="whatsapp-word">🟢 WhatsApp</span>
                </p>

                {submitError && <p className="submit-error">{submitError}</p>}

                <button type="submit" className="register-button" disabled={submitting}>
                  {submitting ? 'Registering…' : 'Register Now at ₹21'}
                </button>
                <p className="pay-icons" aria-label="Accepted payment methods">
                  <span>UPI</span>
                  <span className="pay-visa">VISA</span>
                  <span className="pay-mc">●●</span>
                  <span>RuPay</span>
                  <span>NetBanking</span>
                </p>
                <p className="pay-note">
                  You will be taken to the secure Razorpay checkout to pay ₹21 (UPI, cards,
                  netbanking). Your registration is saved first, then the payment opens.
                </p>
              </form>
            )}
          </section>

          {/* Right: poster, timings, learnings, contact */}
          <section className="right">
            <div className="poster" role="img" aria-label="The Complete AI Horror Content Masterclass poster">
              <p className="poster-live">
                <span className="live-dot">● LIVE</span> MASTERCLASS
              </p>
              <p className="poster-title">
                THE COMPLETE
                <br />
                <span className="poster-red">AI HORROR</span>
                <br />
                CONTENT
                <br />
                MASTERCLASS
              </p>
              <p className="poster-sub">Create AI Horror Videos &amp; Build a Faceless Income Stream</p>
              <p className="poster-with">
                WITH <b>ROHIT BAMOLA</b>
                <span>Founder of The Creator Hub</span>
              </p>
              <div className="poster-chips">
                <span>👻 AI Horror Stories</span>
                <span>🖼️ AI Image Generation</span>
                <span>🎬 AI Video Creation</span>
                <span>💰 Monetization Methods</span>
              </div>
              <div className="poster-foot">
                <span>🔴 LIVE ON ZOOM</span>
                <span>LIMITED SEATS</span>
                <span className="poster-cta">REGISTER NOW AT ₹21 ONLY</span>
              </div>
            </div>

            <h2>Masterclass Timings:</h2>
            <p className="timing">📅 06 December(Sunday)</p>
            <p className="timing">🕐 03 PM</p>

            <h2>What you&apos;ll Learn in this Masterclass?</h2>
            <ul className="learn-list">
              {LEARN_ITEMS.map((item) => (
                <li key={item}>✅ {item}</li>
              ))}
            </ul>

            <h2>Contact Creator</h2>
            <p className="contact">✉️ support@thecreatorhub.team</p>
            <p className="contact">📞 7341183860</p>

            <p className="policies">
              <span>Terms &amp; Conditions</span>
              <span>Privacy Policy</span>
              <span>Refund Policy</span>
            </p>
            <p className="footer-note">© The Creator Hub</p>
          </section>
        </div>
      </div>
    </main>
  );
}
