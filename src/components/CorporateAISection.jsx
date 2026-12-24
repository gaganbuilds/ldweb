import styles from './CorporateAISection.module.css';
import { TECH_COLUMNS } from './CorporateTechLogos';

export default function CorporateAISection() {
  return (
    <section className={styles.section} aria-labelledby="corporate-ai-heading">
      <div className={styles.container}>
        {/* Left Column: Business Messaging & CTAs */}
        <div className={styles.leftCol}>
          <p className={styles.eyebrow}>AI TRANSFORMATION FOR MODERN BUSINESSES</p>

          <h2 id="corporate-ai-heading" className={styles.heading}>
            Turn AI Potential Into Real Business Impact.
          </h2>

          <p className={styles.description}>
            AI is more than a technology trend. When implemented correctly, it can transform how businesses operate, automate repetitive workflows, improve decision-making and create entirely new possibilities. LearnDepth helps teams develop AI capabilities and turn ideas into practical, production-ready solutions.
          </p>

          <div className={styles.ctaGroup}>
            <a href="/hire-from-us" className={styles.primaryCta}>
              Explore Corporate Solutions
            </a>
            <a href="tel:+919980855683" className={styles.secondaryCta}>
              Talk to Our AI Team
            </a>
          </div>

          <p className={styles.supportingLine}>
            From AI awareness and workforce upskilling to custom AI development and implementation.
          </p>
        </div>

        {/* Right Column: Animated Vertical Technology Logo Wall */}
        <div className={styles.rightCol} aria-label="AI, data, and engineering technologies">
          <div className={styles.logoWall}>
            {TECH_COLUMNS.map((column, colIndex) => (
              <div
                key={colIndex}
                className={`${styles.logoColumn} ${
                  colIndex === 0
                    ? styles.colSlow
                    : colIndex === 1
                    ? styles.colMedium
                    : styles.colFast
                } ${colIndex === 2 ? styles.hideOnSmallMobile : ''}`}
              >
                <div className={styles.logoTrack}>
                  {[...column, ...column].map((tech, itemIndex) => (
                    <div
                      key={`${tech.name}-${itemIndex}`}
                      className={styles.logoItem}
                      style={{ opacity: tech.opacity }}
                      aria-hidden={itemIndex >= column.length}
                    >
                      <span className={styles.logoIcon}>{tech.icon}</span>
                      <span className={styles.logoName}>{tech.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
