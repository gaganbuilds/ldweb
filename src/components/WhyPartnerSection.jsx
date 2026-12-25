import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import styles from './WhyPartnerSection.module.css';

function IsometricGridBase({ idPrefix }) {
  return (
    <g>
      <polygon
        points="110,104 196,148 110,192 24,148"
        fill="#ECFCCB"
        stroke="#84CC16"
        strokeWidth="1.2"
      />
      <polygon
        points="92,113 178,157 110,192 24,148"
        fill="#D5EE69"
        fillOpacity="0.65"
      />
      {/* Isometric grid lines */}
      <g stroke="#006747" strokeOpacity="0.22" strokeWidth="1">
        <line x1="45" y1="137" x2="131" y2="181" />
        <line x1="67" y1="126" x2="153" y2="170" />
        <line x1="88" y1="115" x2="174" y2="159" />
        <line x1="45" y1="159" x2="131" y2="115" />
        <line x1="67" y1="170" x2="153" y2="126" />
        <line x1="88" y1="181" x2="174" y2="137" />
      </g>
      <defs>
        <linearGradient id={`${idPrefix}-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#006747" />
          <stop offset="100%" stopColor="#05192D" />
        </linearGradient>
      </defs>
    </g>
  );
}

function TalentIllustration() {
  return (
    <svg viewBox="0 0 220 205" className={styles.illustrationSvg} aria-hidden="true">
      <IsometricGridBase idPrefix="talent" />
      {/* 3D Briefcase & Candidate Node */}
      <g stroke="#05192D" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
        {/* Handle */}
        <path d="M90 66 V56 C90 51 94 48 99 48 H121 C126 48 130 51 130 56 V66" fill="none" />
        {/* Briefcase front */}
        <rect x="64" y="66" width="92" height="64" rx="10" fill="#FFFFFF" />
        {/* Top flap */}
        <path d="M64 88 Q110 104 156 88" fill="none" />
        {/* Clasp */}
        <rect x="103" y="88" width="14" height="14" rx="3" fill="#006747" stroke="#05192D" strokeWidth="3.5" />
        {/* Floating candidate badge */}
        <circle cx="152" cy="54" r="16" fill="#D5EE69" stroke="#05192D" strokeWidth="3.5" />
        <circle cx="152" cy="50" r="4.5" fill="#05192D" stroke="none" />
        <path d="M143 62 C145 57 159 57 161 62" fill="none" stroke="#05192D" strokeWidth="3" />
      </g>
    </svg>
  );
}

function CollaborationIllustration() {
  return (
    <svg viewBox="0 0 220 205" className={styles.illustrationSvg} aria-hidden="true">
      <IsometricGridBase idPrefix="collab" />
      {/* Interlocking Nodes & Collaboration */}
      <g stroke="#05192D" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M72 68 L138 68 L84 118 L148 118" fill="none" strokeWidth="5.5" />
        <circle cx="64" cy="68" r="16" fill="#FFFFFF" />
        <circle cx="64" cy="68" r="6" fill="#006747" stroke="none" />
        <circle cx="146" cy="68" r="13" fill="#D5EE69" />
        <circle cx="80" cy="118" r="13" fill="#D5EE69" />
        <circle cx="154" cy="118" r="16" fill="#FFFFFF" />
        <circle cx="154" cy="118" r="6" fill="#006747" stroke="none" />
      </g>
    </svg>
  );
}

function EcosystemIllustration() {
  return (
    <svg viewBox="0 0 220 205" className={styles.illustrationSvg} aria-hidden="true">
      <IsometricGridBase idPrefix="eco" />
      {/* Upward Growth Bars + Graduation / Learning Node */}
      <g stroke="#05192D" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="66" y="100" width="22" height="34" rx="4" fill="#FFFFFF" />
        <rect x="99" y="80" width="22" height="54" rx="4" fill="#D5EE69" />
        <rect x="132" y="56" width="22" height="78" rx="4" fill="#006747" />
        {/* Growth arrow */}
        <path d="M64 82 L104 54 L126 64 L154 36" fill="none" stroke="#05192D" strokeWidth="4.5" />
        <polyline points="140,36 154,36 154,50" fill="none" stroke="#05192D" strokeWidth="4.5" />
      </g>
    </svg>
  );
}

const BENEFITS_ROWS = [
  {
    id: 'hire-interns',
    heading: 'Build Your Future Workforce with Industry-Ready Talent',
    description:
      'Connect with motivated, skilled and industry-trained interns from LearnDepth Academy. Discover emerging talent who have worked on practical projects and developed the technical skills needed to contribute to real business environments.',
    benefits: [
      'Access trained and motivated student talent.',
      'Discover candidates across multiple technology domains.',
      'Simplify your internship and recruitment pipeline.',
      'Identify potential full-time employees.'
    ],
    Illustration: TalentIllustration
  },
  {
    id: 'co-create',
    heading: 'Collaborate with Us to Build Industry-Driven Programs',
    description:
      "Partner with LearnDepth to design and deliver specialized training programs, workshops, internship initiatives and skill-development experiences aligned with your organization's requirements.",
    benefits: [
      'Co-create customized learning programs.',
      'Conduct expert-led workshops and bootcamps.',
      'Develop practical, project-based learning experiences.',
      'Bridge the gap between academic knowledge and industry expectations.'
    ],
    Illustration: CollaborationIllustration
  },
  {
    id: 'corporate-ecosystem',
    heading: 'Build a Skilled and Future-Ready Workforce',
    description:
      "Transform your organization's learning culture with LearnDepth's corporate training solutions. Equip your employees with practical skills across software development, data analytics, artificial intelligence, cloud computing and emerging technologies.",
    benefits: [
      'Customized corporate training programs.',
      'Upskilling and reskilling for employees.',
      'Practical projects and hands-on learning.',
      'Training aligned with organizational goals and technology requirements.'
    ],
    Illustration: EcosystemIllustration
  }
];

export default function WhyPartnerSection() {
  const sectionRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className={`${styles.section} ${isVisible ? styles.visible : ''}`}
      aria-labelledby="why-partner-heading"
    >
      <div className={styles.container}>
        <header className={styles.header}>
          <h2 id="why-partner-heading" className={styles.heading}>
            Why Partner with LearnDepth?
          </h2>
          <p className={styles.subtitle}>
            Build a stronger talent pipeline, develop industry-relevant learning programs and empower your workforce with LearnDepth Academy. Our partnerships help organizations bridge the gap between academic learning and real-world industry requirements.
          </p>
        </header>

        <div className={styles.rowsStack}>
          {BENEFITS_ROWS.map((row, idx) => {
            const IllustrationComponent = row.Illustration;
            return (
              <article
                key={row.id}
                className={styles.featureRow}
                style={{ transitionDelay: `${idx * 90}ms` }}
              >
                <div className={styles.illustrationCol}>
                  <IllustrationComponent />
                </div>

                <div className={styles.contentCol}>
                  <h3 className={styles.rowHeading}>{row.heading}</h3>
                  <p className={styles.rowDescription}>{row.description}</p>
                  <ul className={styles.benefitsList}>
                    {row.benefits.map((item) => (
                      <li key={item} className={styles.benefitItem}>
                        <Check size={15} strokeWidth={2.5} className={styles.checkIcon} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
