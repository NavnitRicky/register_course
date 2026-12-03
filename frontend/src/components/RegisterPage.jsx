import { useEffect, useState } from 'react';
import {
  checkBackendHealth,
  registerStudent,
  getPaymentKey,
  createPaymentOrder,
  verifyPayment,
} from '../services/apiService.js';

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidWhatsapp(number) {
  const digits = number.replace(/\D/g, '').replace(/^(91|0)/, '');
  return /^[6-9]\d{9}$/.test(digits);
}

// One registration page for every masterclass — all content comes
// from the course data (title, price, poster, learnings...), and the
// form posts to the same REST API with the course id.
export default function RegisterPage({ course }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  // WhatsApp notification consent — checked by default; uncheck to opt out.
  const [whatsappConsent, setWhatsappConsent] = useState(true);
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

  // After a registration is saved, open the Razorpay checkout for the
  // course price. If Razorpay is not configured on the backend, the
  // registration still stands and the page falls back to the
  // payment-link note.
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
        name: course.organizer,
        description: course.title,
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
            setSubmitError(err.message || 'Payment verification failed. Contact the organizer with your payment ID.');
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
      const saved = await registerStudent({
        name: name.trim(),
        email: email.trim(),
        whatsapp,
        courseId: course.id,
        whatsappConsent,
      });
      setRegistered(saved);
      // Registration saved — now take the payment via Razorpay.
      await startPayment(saved);
    } catch (err) {
      setSubmitError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setRegistered(null);
    setPaymentState(null);
    setPaymentId('');
    setName('');
    setEmail('');
    setWhatsapp('');
    setWhatsappConsent(true);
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
          {/* Left: title, organizer, registration form */}
          <section className="left">
            <h1>{course.title}</h1>
            <p className="price-line">
              {course.tagline} <span aria-hidden="true">🚀</span>
            </p>

            <div className="mentor">
              <div className="mentor-logo" aria-hidden="true">{course.organizerInitials}</div>
              <div>
                <p className="mentor-name">{course.organizer}</p>
                <p className="mentor-bio">{course.organizerBio}</p>
              </div>
            </div>

            {registered ? (
              <div className="success" role="status">
                {paymentState === 'paid' ? (
                  <>
                    <p className="success-title congrats-title">
                      🎉 Congratulations! Your slot is booked!
                    </p>
                    <p>
                      Thanks <b>{registered.name}</b> — your seat for{' '}
                      {course.successNote} is confirmed.
                    </p>
                    <p className="paid-box">
                      💳 Payment successful — ₹{course.price} paid.
                      {paymentId && (
                        <>
                          {' '}
                          Payment ID: <span className="mono">{paymentId}</span>
                        </>
                      )}
                    </p>
                    <p className="success-details">
                      Confirmation will come to {registered.email}
                      {registered.whatsappConsent
                        ? <> and WhatsApp updates to {registered.whatsapp}</>
                        : ' (email only — you opted out of WhatsApp updates)'}
                      . Join the WhatsApp community for workshop updates.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="success-title">✅ You&apos;re registered!</p>
                    <p>
                      Thanks <b>{registered.name}</b> — your seat for {course.successNote}{' '}
                      is booked.
                    </p>
                    <p className="success-details">
                      Confirmation will come to {registered.email}
                      {registered.whatsappConsent
                        ? <> and WhatsApp updates to {registered.whatsapp}</>
                        : ' (email only — you opted out of WhatsApp updates)'}
                      .
                    </p>
                    {paymentState === 'opening' && (
                      <p className="paid-box">Opening the secure payment checkout…</p>
                    )}
                    {paymentState === 'cancelled' && (
                      <div className="cancel-box">
                        <p>Payment not completed — your seat is reserved but not confirmed.</p>
                        {submitError && <p className="submit-error">{submitError}</p>}
                        <button
                          type="button"
                          className="register-button"
                          onClick={() => startPayment(registered)}
                        >
                          Pay ₹{course.price} now
                        </button>
                      </div>
                    )}
                    {paymentState === 'unavailable' && (
                      <p className="success-details">
                        Payment checkout is not set up yet — the organizer will share the ₹
                        {course.price} payment link on your WhatsApp.
                      </p>
                    )}
                  </>
                )}
                <button type="button" className="link-button" onClick={resetForm}>
                  Register another person
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <label htmlFor="name">
                  {course.formLabels.name} <span className="required">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
                {errors.name && <p className="field-error">{errors.name}</p>}

                <label htmlFor="email">
                  {course.formLabels.email} <span className="required">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
                {errors.email && <p className="field-error">{errors.email}</p>}

                <label htmlFor="whatsapp">
                  {course.formLabels.whatsapp} <span className="required">*</span>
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
                <label className="consent-label">
                  <input
                    type="checkbox"
                    checked={whatsappConsent}
                    onChange={(e) => setWhatsappConsent(e.target.checked)}
                  />
                  Send me registration, payment and masterclass updates on WhatsApp
                </label>

                {submitError && <p className="submit-error">{submitError}</p>}

                <button type="submit" className="register-button" disabled={submitting}>
                  {submitting ? 'Registering…' : course.buttonText}
                </button>
                <p className="pay-icons" aria-label="Accepted payment methods">
                  <span>UPI</span>
                  <span className="pay-visa">VISA</span>
                  <span className="pay-mc">●●</span>
                  <span>RuPay</span>
                  <span>NetBanking</span>
                </p>
                <p className="pay-note">
                  Secure payment through Razorpay. You will be taken to the secure Razorpay
                  checkout to pay ₹{course.price} (UPI, cards, netbanking). Your registration is
                  saved first, then the payment opens.
                </p>
              </form>
            )}
          </section>

          {/* Right: poster, details, learnings, why join, process, CTA */}
          <section className="right">
            {/* Poster — the organizer's poster image. */}
            <img className="poster-image" src={course.posterImage} alt={course.posterAlt} />

            {course.details.map((section) => (
              <div key={section.label}>
                <h2>{section.label}</h2>
                {section.lines.map((line) => (
                  <p key={line} className="timing">{line}</p>
                ))}
              </div>
            ))}

            <h2>{course.learnHeading}</h2>
            <ul className="learn-list">
              {course.learnItems.map((item) => (
                <li key={item}>✅ {item}</li>
              ))}
            </ul>

            {course.whyJoin && (
              <>
                <h2>{course.whyJoin.heading}</h2>
                <ul className="learn-list">
                  {course.whyJoin.items.map((item) => (
                    <li key={item}>✅ {item}</li>
                  ))}
                </ul>
              </>
            )}

            {course.processSteps && (
              <>
                <h2>{course.processSteps.heading}</h2>
                <ol className="process-list">
                  {course.processSteps.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              </>
            )}

            {course.finalCta && (
              <div className="final-cta">
                <h2>{course.finalCta.heading}</h2>
                <p>{course.finalCta.text}</p>
                <p className="final-price">{course.finalCta.priceLine}</p>
                <button
                  type="button"
                  className="register-button"
                  onClick={() => document.querySelector('.left form button[type="submit"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                >
                  {course.finalCta.buttonText}
                </button>
              </div>
            )}

            {course.community && (
              <div className="community-qr">
                <h2>{course.community.heading}</h2>
                <a href={course.community.link} target="_blank" rel="noreferrer">
                  <img
                    className="community-qr-image"
                    src={course.community.qrImage}
                    alt={`QR code to join the community on Telegram — ${course.community.handle}`}
                  />
                </a>
                <p>{course.community.text}</p>
                <p className="community-handle">{course.community.handle}</p>
              </div>
            )}
          </section>
        </div>
      </div>

    </main>
  );
}
