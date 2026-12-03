import Reveal from './Reveal.jsx';

// The learning journey — six steps from the brief, described only with
// what the masterclass actually teaches (see courses.js learnItems).
const STEPS = [
  { title: 'Introduction to AI Website Builders', text: 'Meet the AI tools that turn your ideas into real websites — and see what they can do.' },
  { title: 'Writing Effective AI Prompts', text: 'Learn how to describe the website you want so the AI builds it the way you imagined.' },
  { title: 'Generating Website Layouts', text: 'Turn your prompt into a complete website layout — structure, sections and style, ready to refine.' },
  { title: 'Customizing Website Designs', text: 'Make the design yours: colours, text, images and sections, until it looks exactly right.' },
  { title: 'Building Responsive Websites', text: 'Make sure your website looks great on phones, tablets and laptops — without writing code.' },
  { title: 'Publishing Your Website', text: 'Take your website live and share it with the world. Walk away with a published site of your own.' },
];

export default function LearnJourney() {
  return (
    <section className="landing-section" id="learn">
      <div className="landing-container">
        <Reveal className="landing-head">
          <span className="landing-eyebrow">✦ What You&apos;ll Learn</span>
          <h2 className="landing-title">Your journey, <span className="grad">step by step</span></h2>
          <p className="landing-subtitle">From your first prompt to a published website — in six clear steps, all inside one live session.</p>
        </Reveal>
        <div className="steps-grid">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={(i % 3) * 0.1}>
              <article className="glass step-card">
                <div className="step-num">{String(i + 1).padStart(2, '0')}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
