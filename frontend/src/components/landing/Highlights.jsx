import Reveal from './Reveal.jsx';
import {
  SparklesIcon, NoCodeIcon, DesignIcon, ToolsIcon, DemoIcon, BeginnerIcon,
} from './Icons.jsx';

// Six masterclass highlights — from the brief, no invented claims.
const HIGHLIGHTS = [
  { icon: <SparklesIcon />, title: 'Build Websites Using AI', text: 'Turn a simple idea into a complete, professional website with the help of modern AI tools.' },
  { icon: <NoCodeIcon />, title: 'No Coding Required', text: 'Zero programming knowledge needed. If you can type a prompt, you can build a website.' },
  { icon: <DesignIcon />, title: 'Professional Website Design', text: 'Create clean, polished designs that look like they came from a professional studio.' },
  { icon: <ToolsIcon />, title: 'Learn Modern AI Tools', text: 'Get hands-on with the AI website builder tools professionals use today.' },
  { icon: <DemoIcon />, title: 'Practical Demonstrations', text: 'Watch real websites being built live, step by step — then build along yourself.' },
  { icon: <BeginnerIcon />, title: 'Beginner Friendly', text: 'Designed for complete beginners — IT or non-IT, student or working professional.' },
];

export default function Highlights() {
  return (
    <section className="landing-section" id="highlights">
      <div className="landing-container">
        <Reveal className="landing-head">
          <span className="landing-eyebrow">✦ Masterclass Highlights</span>
          <h2 className="landing-title">Everything you need to <span className="grad">start building</span></h2>
          <p className="landing-subtitle">A practical, beginner-friendly masterclass built around doing — not just watching.</p>
        </Reveal>
        <div className="cards-grid">
          {HIGHLIGHTS.map((h, i) => (
            <Reveal key={h.title} delay={(i % 3) * 0.1}>
              <article className="glass feature-card">
                <div className="icon-tile">{h.icon}</div>
                <h3>{h.title}</h3>
                <p>{h.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
