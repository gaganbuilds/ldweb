import { Link } from 'react-router-dom';
import { ChevronRight, Home, Layers, Briefcase, Star, Clock, Sparkles } from 'lucide-react';
import styles from './RoadmapDetail.module.css';

export default function RoadmapHero({ roadmap }) {
  return (
    <section className={styles.heroSection} aria-labelledby="roadmap-hero-title">
      <div className={styles.heroContainer}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link to="/" className={styles.breadcrumbLink}>
            <Home size={13} aria-hidden="true" />
            <span>Home</span>
          </Link>
          <ChevronRight size={13} aria-hidden="true" />
          <Link to="/#career-paths-heading" className={styles.breadcrumbLink}>
            Roadmaps
          </Link>
          <ChevronRight size={13} aria-hidden="true" />
          <span className={styles.breadcrumbCurrent}>{roadmap.breadcrumbLabel}</span>
        </nav>

        <div className={styles.heroGrid}>
          <div className={styles.heroLeft}>
            <span className={styles.categoryPill}>
              <Sparkles size={13} strokeWidth={2.2} aria-hidden="true" />
              <span>{roadmap.categoryLabel}</span>
            </span>

            <h1 id="roadmap-hero-title" className={styles.heroTitle}>
              {roadmap.title}
            </h1>

            <p className={styles.heroDesc}>{roadmap.description}</p>

            <div className={styles.heroBadgesRow}>
              <span className={styles.heroBadge}>
                <Layers size={15} className={styles.badgeIcon} aria-hidden="true" />
                <span>{roadmap.stagesCount}</span>
              </span>
              <span className={styles.heroBadge}>
                <Briefcase size={15} className={styles.badgeIcon} aria-hidden="true" />
                <span>{roadmap.projectsCount}</span>
              </span>
              <span className={styles.heroBadge}>
                <Star size={15} className={styles.badgeIcon} aria-hidden="true" />
                <span>{roadmap.difficulty}</span>
              </span>
              <span className={styles.heroBadge}>
                <Clock size={15} className={styles.badgeIcon} aria-hidden="true" />
                <span>{roadmap.duration}</span>
              </span>
            </div>
          </div>

          <div className={styles.heroRight}>
            <div className={styles.heroImageFrame}>
              <img
                src={roadmap.heroImage}
                alt={roadmap.heroAlt}
                className={styles.heroImg}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
