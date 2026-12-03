import Reveal from './Reveal.jsx';
import {
  BeginnerIcon, PracticalIcon, ProjectIcon, ToolsIcon, SpeedIcon, SkillsIcon,
} from './Icons.jsx';

// Why join — six benefit cards from the brief, grounded in the
// masterclass content (beginner friendly, practical, real projects).
const BENEFITS = [
  { icon: <BeginnerIcon />, title: 'Beginner-friendly learning', text: 'No prior coding knowledge required. The masterclass starts from zero and is suitable for everyone.' },
  { icon: <PracticalIcon />, title: 'Practical experience', text: 'Practical, step-by-step learning — you build along live instead of just watching slides.' },
  { icon: <ProjectIcon />, title: 'Real-world projects', text: 'Learn by building an actual website — portfolio, business or e-commerce — and publish it.' },
  { icon: <ToolsIcon />, title: 'Modern AI tools', text: 'Work with the AI website builder tools professionals use to ship websites faster today.' },
  { icon: <SpeedIcon />, title: 'Faster website development', text: 'Go from idea to a live website in hours, not weeks — AI does the heavy lifting.' },
  { icon: <SkillsIcon />, title: 'Valuable future-ready skills', text: 'Understand the complete AI website development workflow — a skill you can use for clients, business or your career.' },
];

export default function WhyJoin() {
  return (
    <section className="landing-section" id="why">
      <div className="landing-container">
        <Reveal className="landing-head">
          <span className="landing-eyebrow">✦ Why Join This Masterclass?</span>
          <h2 className="landing-title">Built for people who want to <span className="grad">actually build</span></h2>
          <p className="landing-subtitle">Not theory. Not recordings you never finish. A live, practical session where you leave with a real website.</p>
        </Reveal>
        <div className="cards-grid">
          {BENEFITS.map((b, i) => (
            <Reveal key={b.title} delay={(i % 3) * 0.1}>
              <article className="glass feature-card">
                <div className="icon-tile">{b.icon}</div>
                <h3>{b.title}</h3>
                <p>{b.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
