import { testimonialService } from '../admin/services/testimonialService';
import { useSupabaseQuery } from '../hooks/useSupabaseQuery';
import styles from './CommunityTestimonials.module.css';

const LINKEDIN_SEARCH_URL = 'https://www.linkedin.com/search/results/all/?keywords=%23learndepth';
const GOOGLE_REVIEWS_URL = 'https://share.google/BqFmPUwNfmvHwYseV';

function getInitials(name) {
  if (!name) return 'LD';
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

export default function CommunityTestimonials() {
  const { data: testimonialsData, loading } = useSupabaseQuery(
    testimonialService.getPublicTestimonials,
    [],
    { retries: 3, initialData: [] }
  );

  const items = Array.isArray(testimonialsData) ? testimonialsData : [];

  return (
    <section className={styles.section} aria-labelledby="community-testimonials-heading">
      <div className={styles.container}>
        {/* Header Row: Heading on Left, LinkedIn & Google Reviews on Right */}
        <header className={styles.headerRow}>
          <h2 id="community-testimonials-heading" className={styles.heading}>
            Why 7,000+ Students Choose LearnDepth
          </h2>

          <div className={styles.actionsGroup}>
            <a
              href={LINKEDIN_SEARCH_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.platformBtn}
            >
              <svg
                className={styles.platformIcon}
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect width="24" height="24" rx="4" fill="#0A66C2" />
                <path
                  d="M7.5 9.5H5V19H7.5V9.5ZM6.25 5.25C5.42 5.25 4.75 5.92 4.75 6.75C4.75 7.58 5.42 8.25 6.25 8.25C7.08 8.25 7.75 7.58 7.75 6.75C7.75 5.92 7.08 5.25 6.25 5.25ZM19 13.75C19 11.18 17.63 9.25 15.13 9.25C13.85 9.25 12.95 9.95 12.55 10.62V9.5H10.15V19H12.65V14.29C12.65 13.05 12.88 11.85 14.42 11.85C15.94 11.85 15.96 13.27 15.96 14.37V19H19V13.75Z"
                  fill="#FFFFFF"
                />
              </svg>
              <span>Read on LinkedIn</span>
            </a>

            <a
              href={GOOGLE_REVIEWS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.platformBtn}
            >
              <svg
                className={styles.platformIcon}
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              <span>Google Reviews</span>
            </a>
          </div>
        </header>

        {/* Three-Column Masonry Layout */}
        {loading ? (
          <div className={styles.statusBox}>Loading student testimonials...</div>
        ) : items.length === 0 ? (
          <div className={styles.statusBox}>
            Explore authentic student experiences and reviews on LinkedIn (#learndepth) and Google Reviews above.
          </div>
        ) : (
          <div className={styles.masonryGrid}>
            {items.map((testimonial) => (
              <article key={testimonial.id} className={styles.card}>
                <p className={styles.quote}>&ldquo;{testimonial.content}&rdquo;</p>

                <div className={styles.authorRow}>
                  <div className={styles.avatar}>
                    {testimonial.profile_image_url ? (
                      <img
                        src={testimonial.profile_image_url}
                        alt={testimonial.name}
                        className={styles.avatarImg}
                        loading="lazy"
                      />
                    ) : (
                      <span className={styles.avatarInitials}>
                        {getInitials(testimonial.name)}
                      </span>
                    )}
                  </div>

                  <div className={styles.authorMeta}>
                    <div className={styles.authorName}>{testimonial.name}</div>
                    {testimonial.bio && (
                      <div className={styles.authorBio}>{testimonial.bio}</div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
