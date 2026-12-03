import Reveal from './Reveal.jsx';

// Project showcase — browser-frame mockups of the kinds of websites
// the masterclass teaches you to build (from courses.js learnItems:
// portfolio, business and e-commerce websites, plus landing pages).
// These are illustrative examples of what you can create with AI.
function MiniSite({ theme }) {
  return (
    <div className={`mini-site ${theme}`}>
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
        <span className="h-btn">Explore →</span>
      </div>
      <div className="mini-tiles">
        <span className="mini-tile t1" />
        <span className="mini-tile t2" />
        <span className="mini-tile t3" />
      </div>
    </div>
  );
}

const PROJECTS = [
  { theme: 'theme-portfolio', tag: 'Portfolio', title: 'Portfolio Website', text: 'Showcase your work, skills and story on a beautiful personal site — built with AI in the session.' },
  { theme: 'theme-business', tag: 'Business', title: 'Business Website', text: 'A professional online presence for your business, service or startup — with pages that convert visitors.' },
  { theme: 'theme-shop', tag: 'E-commerce', title: 'E-commerce Website', text: 'An online store with products, collections and a checkout-ready layout — no coding required.' },
  { theme: 'theme-landing', tag: 'Landing Page', title: 'Landing Page', text: 'A focused page for your product, course or event that turns visitors into customers and sign-ups.' },
];

export default function Showcase() {
  return (
    <section className="landing-section" id="showcase">
      <div className="landing-container">
        <Reveal className="landing-head">
          <span className="landing-eyebrow">✦ Project Showcase</span>
          <h2 className="landing-title">Websites you&apos;ll be able to <span className="grad">build yourself</span></h2>
          <p className="landing-subtitle">Portfolio, business, e-commerce and landing pages — the same kinds of sites you&apos;ll create hands-on in the masterclass.</p>
        </Reveal>
        <div className="showcase-grid">
          {PROJECTS.map((p, i) => (
            <Reveal key={p.title} delay={(i % 2) * 0.1}>
              <article className="glass showcase-card">
                <div className="showcase-frame">
                  <div className="browser-bar">
                    <span className="browser-dots" aria-hidden="true"><i /><i /><i /></span>
                    <span className="browser-url">{p.title.toLowerCase().replace(/ /g, '')}.com</span>
                  </div>
                  <MiniSite theme={p.theme} />
                </div>
                <div className="showcase-body">
                  <span className="showcase-tag">{p.tag}</span>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
