import { Briefcase, Cpu, Bot } from 'lucide-react';
import styles from './AICareerCTASection.module.css';

const CAREER_ROLES = [
  {
    id: 'fde',
    badge: 'IN-DEMAND AI ROLE',
    badgeTone: 'cyan',
    icon: Cpu,
    roleTitle: 'Forward Deployed Engineer (FDE)',
    focus: 'AI Implementation & Production Systems',
    skills: 'Python · FastAPI · Cloud · LLM Integration',
    experience: 'Entry-level (0–2 yrs)',
    packageLabel: '₹10–18 LPA',
    cardVariant: 'back'
  },
  {
    id: 'agentic-ai',
    badge: 'HIGH-GROWTH ROLE',
    badgeTone: 'violet',
    icon: Bot,
    roleTitle: 'Agentic AI Developer',
    focus: 'Autonomous Workflows & RAG Systems',
    skills: 'LangChain · LangGraph · OpenAI · Vector DBs',
    experience: 'Entry-level (0–2 yrs)',
    packageLabel: '₹12–20 LPA',
    cardVariant: 'front'
  }
];

export default function AICareerCTASection() {
  const scrollToPrograms = (e) => {
    const target = document.getElementById('ai-free-courses');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className={styles.section} aria-labelledby="ai-career-cta-heading">
      {/* Subtle Isometric Cube / Network Background Pattern */}
      <svg
        className={styles.bgPattern}
        viewBox="0 0 600 400"
        fill="none"
        aria-hidden="true"
      >
        <g stroke="#38BDF8" strokeOpacity="0.1" strokeWidth="1">
          <path d="M120 40 L200 85 L280 40 L200 -5 Z" />
          <path d="M280 40 L360 85 L440 40 L360 -5 Z" />
          <path d="M40 85 L120 130 L200 85 L120 40 Z" />
          <path d="M200 85 L280 130 L360 85 L280 40 Z" />
          <path d="M360 85 L440 130 L520 85 L440 40 Z" />
          <path d="M120 130 L200 175 L280 130 L200 85 Z" />
          <path d="M280 130 L360 175 L440 130 L360 85 Z" />
          <path d="M200 175 L280 220 L360 175 L280 130 Z" />
        </g>
      </svg>

      <div className={styles.container}>
        {/* Left Side: Career CTA */}
        <div className={styles.leftColumn}>
          <h2 id="ai-career-cta-heading" className={styles.heading}>
            Turn Your AI Skills Into a High-Growth Career
          </h2>

          <p className={styles.description}>
            From learning Python and data science to building intelligent AI applications, develop the skills companies are looking for. Start your journey with LearnDepth and prepare for exciting opportunities in the rapidly growing AI industry.
          </p>

          <a
            href="#ai-free-courses"
            onClick={scrollToPrograms}
            className={styles.ctaButton}
          >
            Explore AI Programs
          </a>

          <p className={styles.supportingLine}>
            Learn Today. Build Tomorrow. Grow Your Career.
          </p>
        </div>

        {/* Right Side: Overlapping AI Job-Role Cards */}
        <div className={styles.rightColumn}>
          <div className={styles.cardsStage}>
            {CAREER_ROLES.map((item) => {
              const IconComp = item.icon;
              return (
                <article
                  key={item.id}
                  className={`${styles.profileCard} ${
                    item.cardVariant === 'back' ? styles.cardBack : styles.cardFront
                  }`}
                >
                  <div className={styles.cardTopRow}>
                    <span
                      className={`${styles.cardBadge} ${
                        item.badgeTone === 'cyan' ? styles.badgeCyan : styles.badgeViolet
                      }`}
                    >
                      {item.badge}
                    </span>
                    <span className={styles.packagePill}>{item.packageLabel}</span>
                  </div>

                  <div className={styles.roleHeader}>
                    <span
                      className={`${styles.roleIconBox} ${
                        item.badgeTone === 'cyan' ? styles.iconCyan : styles.iconViolet
                      }`}
                      aria-hidden="true"
                    >
                      <IconComp size={22} strokeWidth={2} />
                    </span>
                    <div className={styles.roleMeta}>
                      <h3 className={styles.roleTitle}>{item.roleTitle}</h3>
                      <p className={styles.roleFocus}>{item.focus}</p>
                    </div>
                  </div>

                  <p className={styles.skillsLine}>{item.skills}</p>

                  <div className={styles.statsFooter}>
                    <span className={styles.statItem}>
                      <Briefcase size={13} aria-hidden="true" />
                      <span>{item.experience}</span>
                    </span>
                    <span className={styles.industryTag}>Industry Package</span>
                  </div>
                </article>
              );
            })}
          </div>

          <p className={styles.disclaimer}>
            *Illustrative industry role and compensation ranges for career guidance only; not guaranteed outcomes or verified placements.
          </p>
        </div>
      </div>
    </section>
  );
}
