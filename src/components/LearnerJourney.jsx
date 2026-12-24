import { useState, useEffect } from 'react';
import { Lightbulb, Award, Play, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { SAMPLE_CERTIFICATES, CertificateCard } from './SampleCertificates';
import styles from './LearnerJourney.module.css';

const FEATURES = [
  {
    id: 'learning',
    title: 'Learn by Building, Not Just Watching',
    description:
      'Explore practical, interactive courses with guided exercises and real-world coding challenges. Apply what you learn immediately and build confidence with every concept.',
    ctaLabel: 'Explore Learning Programs →',
    href: '/programs',
    icon: Lightbulb
  },
  {
    id: 'certifications',
    title: 'Earn Certifications That Showcase Your Skills',
    description:
      'Validate your knowledge with industry-relevant certifications. Build credibility, demonstrate your practical expertise and strengthen your professional profile.',
    ctaLabel: 'Explore Certifications →',
    href: '/verify-certificate',
    icon: Award
  }
];

export default function LearnerJourney() {
  const [activeTab, setActiveTab] = useState('learning');
  const [activeCertIndex, setActiveCertIndex] = useState(0);
  const [isCertPaused, setIsCertPaused] = useState(false);

  useEffect(() => {
    if (activeTab !== 'certifications' || isCertPaused) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const timer = setInterval(() => {
      setActiveCertIndex((prev) => (prev + 1) % SAMPLE_CERTIFICATES.length);
    }, 2600);

    return () => clearInterval(timer);
  }, [activeTab, isCertPaused]);

  const getRelativeSlot = (index) => {
    const total = SAMPLE_CERTIFICATES.length;
    const diff = (index - activeCertIndex + total) % total;
    // Map to -1 (top), 0 (center), 1 (bottom), 2 (offscreen wrap)
    if (diff === total - 1) return -1;
    return diff;
  };

  return (
    <section className={styles.section} aria-labelledby="learning-model-heading">
      {/* Subtle Perspective Grid */}
      <div className={styles.perspectiveGridWrapper} aria-hidden="true">
        <div className={styles.perspectiveGrid} />
      </div>

      <div className={styles.container}>
        <h2 id="learning-model-heading" className={styles.sectionHeading}>
          Learn Differently. Build Skills That Last.
        </h2>

        <div className={styles.layoutGrid}>
          {/* Left Column: Two Interactive Feature Cards */}
          <div className={styles.cardsColumn} role="tablist" aria-label="Learning model features">
            {FEATURES.map((feature) => {
              const isActive = activeTab === feature.id;
              const IconComponent = feature.icon;

              return (
                <div
                  key={feature.id}
                  role="tab"
                  tabIndex={0}
                  aria-selected={isActive}
                  className={`${styles.featureCard} ${
                    isActive ? styles.featureCardActive : styles.featureCardInactive
                  }`}
                  onClick={() => setActiveTab(feature.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveTab(feature.id);
                    }
                  }}
                >
                  <div className={styles.cardHeader}>
                    <span
                      className={`${styles.iconCircle} ${
                        isActive ? styles.iconCircleActive : styles.iconCircleInactive
                      }`}
                    >
                      <IconComponent size={16} strokeWidth={2.2} />
                    </span>
                    <h3 className={styles.cardHeading}>{feature.title}</h3>
                  </div>

                  <p className={styles.cardDescription}>{feature.description}</p>

                  {isActive && (
                    <a
                      href={feature.href}
                      className={styles.cardCta}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {feature.ctaLabel}
                    </a>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Column: Fixed-Height Interactive Showcase Container */}
          <div className={styles.showcaseColumn}>
            <div className={styles.showcaseContainer} role="tabpanel">
              {/* STATE 1: Interactive Course Showcase */}
              <div
                className={`${styles.statePanel} ${
                  activeTab === 'learning' ? styles.stateActive : styles.stateHidden
                }`}
                aria-hidden={activeTab !== 'learning'}
              >
                <div className={styles.courseMockup}>
                  <div className={styles.mockupTopBar}>
                    <div className={styles.courseMeta}>
                      <span className={styles.courseTitle}>Introduction to Python Programming</span>
                      <span className={styles.lessonBadge}>Lesson 2 of 6</span>
                    </div>
                    <div className={styles.progressBarWrap} aria-hidden="true">
                      <div className={styles.progressBarFill} style={{ width: '42%' }} />
                    </div>
                  </div>

                  <div className={styles.mockupBody}>
                    <div className={styles.lessonHeadingRow}>
                      <h4 className={styles.lessonHeading}>Build a Function to Filter Scores</h4>
                      <span className={styles.challengePill}>Interactive Exercise</span>
                    </div>

                    <div className={styles.editorGrid}>
                      <div className={styles.codePane}>
                        <div className={styles.paneHeader}>
                          <span>script.py</span>
                          <span className={styles.runChip}>
                            <Play size={10} fill="currentColor" />
                            Run
                          </span>
                        </div>
                        <pre className={styles.codeBlock}>
                          <code>
                            <span className={styles.kw}>def</span>{' '}
                            <span className={styles.fn}>filter_scores</span>(scores):{'\n'}
                            {'  '}
                            <span className={styles.kw}>return</span> [s{' '}
                            <span className={styles.kw}>for</span> s{' '}
                            <span className={styles.kw}>in</span> scores{' '}
                            <span className={styles.kw}>if</span> s &gt;= 80]{'\n\n'}
                            scores = [72, 85, 91, 64, 88]{'\n'}
                            <span className={styles.fn}>print</span>(filter_scores(scores))
                          </code>
                        </pre>
                      </div>

                      <div className={styles.outputPane}>
                        <div className={styles.paneHeader}>
                          <span>Output</span>
                        </div>
                        <div className={styles.outputContent}>
                          <div className={styles.outputResult}>[85, 91, 88]</div>
                          <div className={styles.outputPass}>
                            <CheckCircle2 size={13} />
                            <span>All test cases passed</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className={styles.mockupFooter}>
                    <span className={styles.footerBrand}>LearnDepth Interactive Lab</span>
                    <div className={styles.lessonNav}>
                      <span className={styles.navPill}>
                        <ChevronLeft size={12} /> Prev
                      </span>
                      <span className={styles.navPillActive}>
                        Next <ChevronRight size={12} />
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* STATE 2: Vertical Certificate Showcase */}
              <div
                className={`${styles.statePanel} ${
                  activeTab === 'certifications' ? styles.stateActive : styles.stateHidden
                }`}
                aria-hidden={activeTab !== 'certifications'}
                onMouseEnter={() => setIsCertPaused(true)}
                onMouseLeave={() => setIsCertPaused(false)}
              >
                <div className={styles.certStage}>
                  {SAMPLE_CERTIFICATES.map((cert, index) => {
                    const slot = getRelativeSlot(index);
                    let slotClass = styles.certSlotHidden;
                    if (slot === -1) slotClass = styles.certSlotTop;
                    else if (slot === 0) slotClass = styles.certSlotCenter;
                    else if (slot === 1) slotClass = styles.certSlotBottom;

                    return (
                      <div key={cert.id} className={`${styles.certSlot} ${slotClass}`}>
                        <CertificateCard certificate={cert} />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
