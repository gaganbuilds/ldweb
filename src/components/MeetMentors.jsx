import { Code2, BarChart3, Cpu, Lightbulb, Sparkles, Workflow, Terminal, ArrowRight } from 'lucide-react';
import styles from './MeetMentors.module.css';

// Replace `photo: null` with imported mentor portrait assets when available:
const MENTORS = [
  {
    id: 'hemantha-s',
    name: 'Hemantha S',
    initials: 'HS',
    photo: null,
    summary: 'Data Scientist, R&D, Ericsson · Mentor @ LearnDepth Academy',
    expertise: [
      { label: 'Python & Data Analysis', icon: Code2 },
      { label: 'Statistical Analysis & ML', icon: BarChart3 },
      { label: 'Data-Driven Problem Solving', icon: Lightbulb }
    ]
  },
  {
    id: 'gagan-k-m',
    name: 'Gagan K M',
    initials: 'GK',
    photo: null,
    summary: 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy',
    expertise: [
      { label: 'Artificial Intelligence & ML', icon: Cpu },
      { label: 'Generative AI & Agentic AI', icon: Sparkles },
      { label: 'AI Automation & Python Dev', icon: Workflow }
    ]
  }
];

export default function MeetMentors() {
  return (
    <section className={styles.section} aria-labelledby="meet-mentors-heading">
      <div className={styles.geometricGrid} aria-hidden="true" />

      <div className={styles.container}>
        <header className={styles.header}>
          <h2 id="meet-mentors-heading" className={styles.heading}>
            Learn from Industry Practitioners
          </h2>
          <p className={styles.description}>
            Learn from professionals who bring real-world experience, practical knowledge and industry perspectives into every learning journey.
          </p>
        </header>

        <div className={styles.cardsGrid}>
          {MENTORS.map((mentor) => (
            <article key={mentor.id} className={styles.card}>
              <div className={styles.cardTop}>
                <div className={styles.profileHeader}>
                  <div className={styles.avatarWrapper}>
                    {mentor.photo ? (
                      <img
                        src={mentor.photo}
                        alt={mentor.name}
                        className={styles.avatarImg}
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className={styles.avatarPlaceholder}
                        role="img"
                        aria-label={`${mentor.name} profile portrait placeholder`}
                      >
                        <span>{mentor.initials}</span>
                      </div>
                    )}
                  </div>

                  <div className={styles.identity}>
                    <span className={styles.learnWith}>Learn with</span>
                    <h3 className={styles.mentorName}>{mentor.name}</h3>
                  </div>
                </div>

                <p className={styles.summary}>{mentor.summary}</p>
              </div>

              <div className={styles.divider} aria-hidden="true" />

              <ul className={styles.expertiseList}>
                {mentor.expertise.map((item) => {
                  const IconComponent = item.icon;
                  return (
                    <li key={item.label} className={styles.expertiseItem}>
                      <IconComponent size={15} strokeWidth={2} className={styles.expertiseIcon} aria-hidden="true" />
                      <span>{item.label}</span>
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>

        <div className={styles.ctaRow}>
          <a href="/programs" className={styles.bottomCta}>
            <span>Explore Learning with Our Mentors</span>
            <ArrowRight size={14} strokeWidth={2.2} />
          </a>
        </div>
      </div>
    </section>
  );
}
