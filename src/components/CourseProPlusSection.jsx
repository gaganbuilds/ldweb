import { Check, Crown } from 'lucide-react';
import styles from './CourseProPlusSection.module.css';

const DEFAULT_PRO_BENEFITS = [
  'Live Interactive Classes',
  '1:1 Expert Mentorship',
  'Placement Support',
  'Industry Projects & Career Preparation'
];

export default function CourseProPlusSection({ course, onExploreProPlus }) {
  const pro = course?.proPlus || {};
  const title = pro.title || `${course?.fullTitle || 'Course'} Pro+`;
  const subtitle =
    pro.subtitle ||
    'Live mentor-led sessions, 1:1 guidance, practical industry projects, and dedicated career preparation.';
  const benefits = pro.benefits && pro.benefits.length > 0 ? pro.benefits : DEFAULT_PRO_BENEFITS;
  const iconClass = pro.thumbnailIconClass || course?.tools?.[0]?.deviconClass || 'devicon-python-plain';

  return (
    <section className={styles.section} aria-labelledby="pro-plus-heading">
      <div className={styles.container}>
        <header className={styles.header}>
          <h2 id="pro-plus-heading" className={styles.heading}>
            Take Your Skills Further with LearnDepth Pro+
          </h2>
          <p className={styles.description}>
            Go beyond learning with expert mentorship, live training, practical projects and dedicated career support to become industry-ready.
          </p>
        </header>

        <div className={styles.outerFrame}>
          <div className={styles.proCard}>
            {/* Left: Emerald Premium Thumbnail */}
            <div className={styles.thumbnailBox}>
              <div className={styles.thumbnailGrid} aria-hidden="true" />

              <span className={styles.proBadge}>
                <Crown size={12} strokeWidth={2.4} aria-hidden="true" />
                <span>PRO+</span>
              </span>

              <div className={styles.techVisual} aria-hidden="true">
                <i className={`${iconClass} ${styles.techDevicon}`} />
              </div>

              <div className={styles.logoChip}>
                <img
                  src="/images/logold.png"
                  alt="LearnDepth Academy"
                  className={styles.thumbLogo}
                />
              </div>
            </div>

            {/* Right: Pro+ Details & CTA */}
            <div className={styles.contentBox}>
              <h3 className={styles.courseProTitle}>{title}</h3>
              <p className={styles.courseProSubtitle}>{subtitle}</p>

              <ul className={styles.benefitsRow}>
                {benefits.map((benefit) => (
                  <li key={benefit} className={styles.benefitItem}>
                    <Check size={15} strokeWidth={2.5} className={styles.checkIcon} aria-hidden="true" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <div className={styles.ctaArea}>
                <button
                  type="button"
                  className={styles.ctaBtn}
                  onClick={onExploreProPlus}
                >
                  Explore Pro+
                </button>
                <p className={styles.ctaNote}>
                  Unlock premium learning and career support.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
