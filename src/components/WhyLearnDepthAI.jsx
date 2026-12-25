import row1Img from '../assets/why-ai-1-projects.jpg';
import row2Img from '../assets/why-ai-2-skills.jpg';
import row3Img from '../assets/why-ai-3-tools.jpg';
import row4Img from '../assets/why-ai-4-opportunities.jpg';
import styles from './WhyLearnDepthAI.module.css';

const ROWS = [
  {
    id: 'projects',
    heading: 'Learn AI by Building Real Projects',
    description:
      'Move beyond watching tutorials and start building. Explore Python, machine learning and AI applications through practical exercises and projects that help you understand how technology works in the real world.',
    image: row1Img,
    imageAlt: 'College student working on a laptop with a Python and machine learning script visible on screen'
  },
  {
    id: 'skills',
    heading: 'Learn the Skills That Matter',
    description:
      "Build a strong foundation in Python, data science, machine learning and generative AI. Follow a structured learning journey focused on relevant concepts, practical tools and skills used across today's technology industry.",
    image: row2Img,
    imageAlt: 'AI and Data Science learning dashboard displaying data visualizations, loss curves, and ML workflows'
  },
  {
    id: 'tools',
    heading: 'Learn with AI Tools by Your Side',
    description:
      'Discover how modern AI tools can support your learning and problem-solving. Experiment with generative AI, explore intelligent applications and learn to use emerging technologies productively and responsibly.',
    image: row3Img,
    imageAlt: 'Student interacting with an AI coding assistant interface on a laptop in a modern study room'
  },
  {
    id: 'opportunities',
    heading: 'Turn Your Learning into Real Opportunities',
    description:
      'Connect what you learn with what you can build. Develop projects, strengthen your portfolio and gain practical experience that helps you prepare for internships and future opportunities in AI and technology.',
    image: row4Img,
    imageAlt: 'Four-step AI learning journey connecting Python, building AI projects, portfolio showcase, and career readiness'
  }
];

export default function WhyLearnDepthAI() {
  return (
    <section className={styles.section} aria-labelledby="why-learndepth-ai-heading">
      <div className={styles.container}>
        <header className={styles.header}>
          <h2 id="why-learndepth-ai-heading" className={styles.heading}>
            Why LearnDepth for AI?
          </h2>
          <p className={styles.subtitle}>
            From building your first AI project to understanding how intelligent systems work, discover a practical learning experience designed to prepare you for the future of technology.
          </p>
        </header>

        <div className={styles.rowsStack}>
          {ROWS.map((row) => (
            <article key={row.id} className={styles.row}>
              <div className={styles.textCol}>
                <h3 className={styles.rowHeading}>{row.heading}</h3>
                <p className={styles.rowDescription}>{row.description}</p>
              </div>

              <div className={styles.imageCol}>
                <div className={styles.imageFrame}>
                  <img
                    src={row.image}
                    alt={row.imageAlt}
                    className={styles.rowImage}
                    loading="lazy"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
