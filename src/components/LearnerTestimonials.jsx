import { useState, useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import styles from './LearnerTestimonials.module.css';

const STATS = [
  { value: '7000+', label: 'Students Learning' },
  { value: '4.6/5', label: 'Learner Reviews' },
  { value: '100%', label: 'Learning Experience' },
  { value: '40+', label: 'Hiring Partners' }
];

const DEFAULT_TESTIMONIAL = {
  id: 'mamatha-story',
  headline: 'I am able to crack a Product Developer role starting as a beginner',
  content:
    'When I started at LearnDepth, I was a complete beginner with very little practical development experience. Through structured learning, hands-on projects and continuous mentorship, I built strong problem-solving and engineering skills that helped me confidently crack a Product Developer role.',
  name: 'Mamatha K',
  bio: 'Pre-final year Student',
  profile_image_url: '/images/mamatha.png'
};

export default function LearnerTestimonials() {
  const [statsVisible, setStatsVisible] = useState(false);
  const statsRef = useRef(null);

  useEffect(() => {
    const el = statsRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setStatsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const current = DEFAULT_TESTIMONIAL;
  const displayHeadline = current.headline;

  return (
    <section className={styles.section} aria-labelledby="student-success-heading">
      <div className={styles.container}>
        {/* Section Heading */}
        <header className={styles.header}>
          <p className={styles.eyebrow}>YOUR GROWTH IS OUR MISSION</p>
          <h2 id="student-success-heading" className={styles.heading}>
            Every Beginner Has a Journey. Let&apos;s Build Yours.
          </h2>
        </header>

        {/* Four Horizontal Statistics */}
        <div
          ref={statsRef}
          className={`${styles.statsGrid} ${statsVisible ? styles.statsVisible : ''}`}
        >
          {STATS.map((stat) => (
            <div key={stat.label} className={styles.statItem}>
              <div className={styles.statValue}>{stat.value}</div>
              <div className={styles.statLabel}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Main Testimonial Panel */}
        <div className={styles.panelWrapper}>
          <div className={styles.testimonialPanel}>
            {/* Left Side (48%): Student Testimonial */}
            <div className={styles.panelLeft}>
              <div>
                <h3 className={styles.quoteHeadline}>&ldquo;{displayHeadline}&rdquo;</h3>
                <p className={styles.quoteBody}>{current.content}</p>
              </div>

              <div className={styles.panelFooter}>
                <div className={styles.studentMeta}>
                  <div className={styles.studentName}>{current.name}</div>
                  <div className={styles.studentRole}>{current.bio}</div>
                </div>
              </div>
            </div>

            {/* Right Side (52%): Student Image Area */}
            <div className={styles.panelRight}>
              <div className={styles.mediaBox}>
                {current.profile_image_url && (
                  <img
                    src={current.profile_image_url}
                    alt={current.name}
                    className={styles.studentPhoto}
                    loading="lazy"
                  />
                )}
                <div className={styles.mediaOverlay}>
                  <span className={styles.storyLabel}>Student Story</span>
                  <div className={styles.overlayName}>{current.name}</div>
                  <div className={styles.overlayRole}>{current.bio}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Promotional CTA Banner */}
        <div className={styles.ctaBanner}>
          <div className={styles.ctaContent}>
            <p className={styles.ctaEyebrow}>YOUR JOURNEY STARTS HERE</p>
            <h3 className={styles.ctaHeading}>
              Everyone Starts as a Beginner. We Help You Become a Professional.
            </h3>
            <p className={styles.ctaDescription}>
              You don&apos;t need to know everything before you start. All you need is the willingness to learn. We&apos;ll help you build the skills, confidence and practical experience to move towards your career goals.
            </p>
          </div>

          <a href="/programs" className={styles.ctaButton}>
            <span>Start My Journey</span>
            <ArrowRight size={17} strokeWidth={2.2} />
          </a>
        </div>
      </div>
    </section>
  );
}
