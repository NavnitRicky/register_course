import { motion, useReducedMotion } from 'framer-motion';
import Reveal from './Reveal.jsx';

// Hero — headline, supporting copy, CTAs, badges, and an AI website
// builder visual: a browser-frame mockup with a prompt, a generated
// preview and floating cards. All copy comes from the course data.
export default function Hero({ course }) {
  const reduce = useReducedMotion();
  const details = course.details?.[0]?.lines || [];

  const float = (delay) =>
    reduce ? {} : { animate: { y: [0, -9, 0] }, transition: { duration: 4.5, delay, repeat: Infinity, ease: 'easeInOut' } };

  return (
    <section className="landing-hero" id="top">
      <div className="landing-container">
        <div className="hero-grid">
          <Reveal>
            <span className="landing-eyebrow">✦ Live Online Masterclass</span>
            <h1>
              Build Professional Websites Using <span className="grad">AI</span> — Without Coding!
            </h1>
            <p className="hero-desc">
              Learn to create stunning, responsive websites with modern AI tools —{' '}
              <b>no coding knowledge needed.</b> In one 3-hour live session, go from an
              idea to a real website you built and published yourself.
            </p>
            <div className="hero-ctas">
              <a className="btn btn-primary" href="#register">Join Masterclass Now →</a>
              <a className="btn btn-ghost" href="#learn">Explore What You&apos;ll Learn</a>
            </div>
            <div className="hero-badges">
              {details.map((line) => (
                <span key={line} className="hero-badge">{line}</span>
              ))}
            </div>
            <div className="hero-price">
              <span className="now"><span>₹</span>{course.price}</span>
              <span className="note">for the complete 3-hour<br />live masterclass</span>
            </div>
          </Reveal>

          <Reveal delay={0.15} className="hero-visual">
            <div className="hero-glow" aria-hidden="true" />
            <div className="builder-frame">
              <div className="browser-bar">
                <span className="browser-dots" aria-hidden="true"><i /><i /><i /></span>
                <span className="browser-url">ai-builder — your website, generated</span>
              </div>
              <div className="builder-body">
                <div className="ai-prompt">
                  <span className="spark" aria-hidden="true">✨</span>
                  <span className="prompt-text">Create a modern portfolio website for a photographer…</span>
                  <button type="button" className="gen-btn" tabIndex={-1}>Generate</button>
                </div>
                <div className="mini-site">
                  <div className="mini-nav">
                    <span className="logo-dot" />
                    <span className="nav-line" style={{ width: 52 }} />
                    <span className="nav-line" style={{ width: 34 }} />
                    <span className="nav-line" style={{ width: 34 }} />
                  </div>
                  <div className="mini-hero">
                    <div className="h-line" />
                    <div className="h-line short" />
                    <div className="h-sub" />
                    <span className="h-btn">View my work</span>
                  </div>
                  <div className="mini-tiles">
                    <span className="mini-tile t1" />
                    <span className="mini-tile t2" />
                    <span className="mini-tile t3" />
                  </div>
                </div>
              </div>
            </div>
            <motion.div className="float-chip c1" {...float(0)}>✨ Layout generated</motion.div>
            <motion.div className="float-chip c2" {...float(1.2)}>📱 Responsive preview</motion.div>
            <motion.div className="float-chip c3" {...float(2.1)}>🎨 Design ready</motion.div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
