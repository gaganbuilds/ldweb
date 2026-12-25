import { useState, useEffect } from 'react';
import { Star, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { getCourseReviewsConfig } from '../data/courseReviewsData';
import styles from './CourseReviewsSection.module.css';

const GOOGLE_REVIEWS_URL = 'https://share.google/BqFmPUwNfmvHwYseV';
const LINKEDIN_SEARCH_URL = 'https://www.linkedin.com/search/results/all/?keywords=%23learndepth';

function StarRow({ count = 5, filled = 5, size = 15 }) {
  return (
    <span className={styles.starRow} aria-label={`${filled} out of ${count} stars`}>
      {Array.from({ length: count }).map((_, i) => {
        const isFilled = i < filled;
        return (
          <Star
            key={i}
            size={size}
            fill={isFilled ? '#16A34A' : 'transparent'}
            color={isFilled ? '#16A34A' : '#CBD5E1'}
            strokeWidth={2}
            aria-hidden="true"
          />
        );
      })}
    </span>
  );
}

function ReviewCard({ review }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className={styles.reviewCard}>
      <div className={styles.cardAccentBar} aria-hidden="true" />

      <div className={styles.cardHeader}>
        <div className={styles.cardMetaTop}>
          {review.studentName && (
            <span className={styles.studentName}>{review.studentName}</span>
          )}
          <span className={styles.courseTag}>{review.courseName}</span>
        </div>
        <div className={styles.cardRatingRow}>
          <span className={styles.cardScore}>{Number(review.rating).toFixed(1)}</span>
          <StarRow count={5} filled={Math.round(review.rating)} size={14} />
        </div>
      </div>

      <h4 className={styles.cardHeadline}>&ldquo;{review.headline}&rdquo;</h4>

      <p className={`${styles.cardBody} ${expanded ? styles.cardBodyExpanded : styles.cardBodyClamped}`}>
        {review.description}
      </p>

      <button
        type="button"
        className={styles.readMoreBtn}
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
      >
        {expanded ? 'Read Less' : 'Read More'}
      </button>
    </article>
  );
}

export default function CourseReviewsSection({ course }) {
  const config = getCourseReviewsConfig(course);
  const reviews = config.testimonials || [];
  const [startIndex, setStartIndex] = useState(0);
  const [cardsPerView, setCardsPerView] = useState(2);

  useEffect(() => {
    const updateCardsPerView = () => {
      setCardsPerView(window.innerWidth < 768 ? 1 : 2);
    };
    updateCardsPerView();
    window.addEventListener('resize', updateCardsPerView);
    return () => window.removeEventListener('resize', updateCardsPerView);
  }, []);

  useEffect(() => {
    setStartIndex(0);
  }, [course?.slug]);

  const maxIndex = Math.max(0, reviews.length - cardsPerView);
  const clampedStart = Math.min(startIndex, maxIndex);
  const visibleReviews = reviews.slice(clampedStart, clampedStart + cardsPerView);

  const handlePrev = () => {
    setStartIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setStartIndex((prev) => Math.min(maxIndex, prev + 1));
  };

  return (
    <section className={styles.section} aria-labelledby="learner-reviews-heading">
      <div className={styles.container}>
        {/* Trust Heading */}
        <header className={styles.trustHeader}>
          <h2 id="learner-reviews-heading" className={styles.trustHeading}>
            Trusted by 200+ Learners
          </h2>
          <p className={styles.trustSubtitle}>
            Building practical technology skills and careers with LearnDepth Academy.
          </p>

          <div className={styles.platformLinks}>
            <a
              href={GOOGLE_REVIEWS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.platformLink}
            >
              <span>Verified Google Reviews</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
            <span className={styles.platformDot} aria-hidden="true">&middot;</span>
            <a
              href={LINKEDIN_SEARCH_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.platformLink}
            >
              <span>Read on LinkedIn (#learndepth)</span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          </div>
        </header>

        {/* Learner Rating Summary */}
        <div className={styles.ratingSummaryWrap}>
          <div className={styles.summaryTitleRow}>
            <h3 className={styles.summaryHeading}>Learner Reviews</h3>
            {config.isSample && (
              <span className={styles.samplePill}>Illustrative Sample Preview</span>
            )}
          </div>

          <div className={styles.ratingDashboard}>
            <div className={styles.avgCol}>
              <div className={styles.avgNumber}>{config.averageRating}</div>
              <StarRow count={5} filled={Math.round(config.averageRating)} size={18} />
              {config.totalLabel && (
                <p className={styles.avgLabel}>{config.totalLabel}</p>
              )}
            </div>

            <div className={styles.barsCol}>
              {config.distribution.map((row) => (
                <div key={row.stars} className={styles.distRow}>
                  <div className={styles.barTrack} aria-hidden="true">
                    <div
                      className={styles.barFill}
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                  <div className={styles.distStars}>
                    <StarRow count={5} filled={row.stars} size={13} />
                  </div>
                  <span className={styles.distPercent}>{row.percent}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Two-Column Testimonial Carousel */}
        <div className={styles.carouselWrap}>
          <button
            type="button"
            className={`${styles.carouselBtn} ${styles.prevBtn}`}
            onClick={handlePrev}
            disabled={clampedStart === 0}
            aria-label="Previous learner reviews"
          >
            <ChevronLeft size={18} strokeWidth={2.3} />
          </button>

          <div className={styles.cardsGrid}>
            {visibleReviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>

          <button
            type="button"
            className={`${styles.carouselBtn} ${styles.nextBtn}`}
            onClick={handleNext}
            disabled={clampedStart >= maxIndex}
            aria-label="Next learner reviews"
          >
            <ChevronRight size={18} strokeWidth={2.3} />
          </button>
        </div>
      </div>
    </section>
  );
}
