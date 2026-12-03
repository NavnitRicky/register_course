import Reveal from './Reveal.jsx';

// Final CTA — scrolls smoothly to the registration form.
export default function FinalCta({ course }) {
  return (
    <section className="landing-section" id="final">
      <div className="landing-container">
        <Reveal>
          <div className="final-cta-panel">
            <h2>Your Journey into <span className="grad">AI Website Building</span> Starts Here.</h2>
            <p>One live session. One real website. Zero coding. Join the masterclass and build your first professional website with AI.</p>
            <a className="btn btn-primary" href="#register">Join Masterclass Now →</a>
            <div className="final-cta-price">Complete masterclass — just ₹{course.price} · 3 hours · Live online</div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
