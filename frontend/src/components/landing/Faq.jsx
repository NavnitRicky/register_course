import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import Reveal from './Reveal.jsx';

// FAQ — answers use only existing project information (course data and
// the registration flow). No date is published for the masterclass, so
// none is claimed here.
const FAQS = [
  {
    q: 'Do I need coding knowledge?',
    a: 'No. No prior coding knowledge is required — the masterclass is built for people with zero coding background. If you can describe what you want, the AI tools do the building.',
  },
  {
    q: 'Is this suitable for beginners?',
    a: 'Yes, it is beginner friendly. It is suitable for IT and non-IT students, complete beginners, business owners and working professionals.',
  },
  {
    q: 'Which AI tools will be used?',
    a: 'You will learn modern AI website builder tools — the tools used to generate layouts, customize designs and publish websites without coding. Everything is demonstrated live, step by step.',
  },
  {
    q: 'Will I build a real website?',
    a: 'Yes. You learn by building an actual website during the masterclass — a portfolio, business or e-commerce site — and you will learn how to customize and publish it.',
  },
  {
    q: 'How can I register?',
    a: 'Fill in your name, email and WhatsApp number in the registration form below, click Register Now at ₹29, and complete the payment securely through Razorpay. Your seat is confirmed once the payment succeeds.',
  },
  {
    q: 'How will I receive confirmation?',
    a: 'After your payment succeeds, your confirmation comes to your email, and updates — including workshop and joining details — come to you on WhatsApp. Join the WhatsApp community shared after registration for updates.',
  },
];

export default function Faq() {
  const [open, setOpen] = useState(0);
  const reduce = useReducedMotion();

  return (
    <section className="landing-section" id="faq">
      <div className="landing-container">
        <Reveal className="landing-head">
          <span className="landing-eyebrow">✦ Frequently Asked Questions</span>
          <h2 className="landing-title">Questions? <span className="grad">Answered.</span></h2>
        </Reveal>
        <div className="faq-list">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={f.q} delay={i * 0.05}>
                <div className={`glass faq-item${isOpen ? ' open' : ''}`}>
                  <button
                    type="button"
                    className="faq-q"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                  >
                    {f.q}
                    <span className="faq-icon" aria-hidden="true">+</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        className="faq-a"
                        initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                        exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: 'easeInOut' }}
                      >
                        <p>{f.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
