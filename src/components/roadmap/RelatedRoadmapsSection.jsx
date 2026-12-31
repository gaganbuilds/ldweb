import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Layers, Star } from 'lucide-react';
import { getRelatedRoadmaps } from '../../data/roadmapsData';
import styles from './RoadmapDetail.module.css';

export default function RelatedRoadmapsSection({ currentSlug }) {
  const related = getRelatedRoadmaps(currentSlug, 3);
  if (!related.length) return null;

  return (
    <section className={styles.relatedSection} aria-labelledby="related-roadmaps-heading">
      <div className={styles.mainContainer}>
        <header className={styles.relatedHeader}>
          <p className={styles.relatedEyebrow}>EXPLORE MORE PATHS</p>
          <h2 id="related-roadmaps-heading" className={styles.relatedHeading}>
            Related Learning Roadmaps
          </h2>
          <p className={styles.relatedSubtitle}>
            Continue your career progression with complementary technology roadmaps.
          </p>
        </header>

        <div className={styles.relatedGrid}>
          {related.map((item) => (
            <Link
              key={item.slug}
              to={`/roadmaps/${item.slug}`}
              className={styles.relatedCard}
            >
              <div className={styles.relatedThumbWrap}>
                <img
                  src={item.heroImage}
                  alt={item.heroAlt}
                  className={styles.relatedThumbImg}
                  loading="lazy"
                />
              </div>

              <div className={styles.relatedBody}>
                <h3 className={styles.relatedTitle}>{item.title}</h3>

                <div className={styles.relatedMeta}>
                  <span>
                    <Layers size={13} className={styles.greenAccentIcon} aria-hidden="true" />
                    {item.stagesCount}
                  </span>
                  <span>
                    <Star size={13} className={styles.greenAccentIcon} aria-hidden="true" />
                    {item.difficulty}
                  </span>
                  <span>
                    <Clock size={13} className={styles.greenAccentIcon} aria-hidden="true" />
                    {item.duration}
                  </span>
                </div>

                <p className={styles.relatedDesc}>{item.description}</p>
              </div>

              <div className={styles.relatedFooter}>
                <span className={styles.relatedLinkText}>
                  <span>Explore Roadmap</span>
                  <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
