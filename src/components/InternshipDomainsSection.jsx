import {
  BrainCircuit,
  Layers,
  BarChart3,
  Sparkles,
  Code2,
  Workflow,
  Megaphone,
  Briefcase,
  Video,
  PenTool,
  ChevronRight,
  ArrowRight
} from 'lucide-react';
import studentCutout from '../assets/student.png';
import styles from './InternshipDomainsSection.module.css';

export const INTERNSHIP_DOMAINS = [
  {
    title: 'Artificial Intelligence & Machine Learning',
    icon: BrainCircuit,
    href: '/internships/machine-learning'
  },
  {
    title: 'Full Stack Development',
    icon: Layers,
    href: '/programs/full-stack-development'
  },
  {
    title: 'Data Science & Analytics',
    icon: BarChart3,
    href: '/internships/data-science'
  },
  {
    title: 'Generative AI & Agentic AI',
    icon: Sparkles,
    href: '/internships/ai'
  },
  {
    title: 'Python & Java Programming',
    icon: Code2,
    href: '/internships/python'
  },
  {
    title: 'AI Automation & Workflow Development',
    icon: Workflow,
    href: '#internship-form'
  },
  {
    title: 'Digital Marketing & Growth',
    icon: Megaphone,
    href: '/internships/sales-marketing'
  },
  {
    title: 'Sales & Business Development',
    icon: Briefcase,
    href: '/internships/sales-marketing'
  },
  {
    title: 'Video Editing & Creative Production',
    icon: Video,
    href: '#internship-form'
  },
  {
    title: 'Content Writing & Content Strategy',
    icon: PenTool,
    href: '#internship-form'
  }
];

export default function InternshipDomainsSection() {
  return (
    <section className={styles.section} aria-labelledby="internship-domains-heading">
      <div className={styles.container}>
        {/* PART 1 — Internship Domains Two-Column Layout */}
        <div className={styles.domainsLayout}>
          <div className={styles.leftCol}>
            <p className={styles.eyebrow}>MASTER SKILLS. BUILD YOUR CAREER.</p>
            <h2 id="internship-domains-heading" className={styles.heading}>
              Find Your Internship Path.
            </h2>
            <p className={styles.description}>
              Explore in-demand technology and creative domains. Build practical skills, work on real-world projects and gain experience that prepares you for professional opportunities.
            </p>

            <div className={styles.ctaBlock}>
              <a href="#internship-form" className={styles.primaryCta}>
                <span>Explore Internship Opportunities</span>
                <ArrowRight size={15} strokeWidth={2.2} />
              </a>
              <p className={styles.ctaSupporting}>
                Turn your skills into practical experience.
              </p>
            </div>
          </div>

          <div className={styles.rightCol}>
            <div className={styles.domainsGrid}>
              {INTERNSHIP_DOMAINS.map((domain) => {
                const IconComponent = domain.icon;
                return (
                  <a key={domain.title} href={domain.href} className={styles.domainCard}>
                    <span className={styles.domainLeft}>
                      <IconComponent
                        size={18}
                        strokeWidth={1.9}
                        className={styles.domainIcon}
                        aria-hidden="true"
                      />
                      <span className={styles.domainTitle}>{domain.title}</span>
                    </span>
                    <ChevronRight
                      size={16}
                      strokeWidth={2}
                      className={styles.domainArrow}
                      aria-hidden="true"
                    />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* PART 2 — Free Short Courses CTA Banner */}
        <div className={styles.freeCoursesBanner}>
          {/* Subtle Geometric Background Shapes */}
          <svg
            className={styles.bannerShapes}
            viewBox="0 0 420 200"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="110" cy="40" r="85" fill="rgba(22, 163, 74, 0.06)" />
            <rect x="200" y="30" width="130" height="130" rx="12" fill="rgba(22, 163, 74, 0.05)" />
            <path d="M350 200 A 90 90 0 0 1 420 110 L 420 200 Z" fill="rgba(22, 163, 74, 0.07)" />
          </svg>

          <div className={styles.bannerImageCol}>
            <img
              src={studentCutout}
              alt="LearnDepth Academy Student"
              className={styles.bannerStudentImg}
              loading="lazy"
            />
          </div>

          <div className={styles.bannerContentCol}>
            <p className={styles.bannerEyebrow}>LEARNDEPTH ACADEMY</p>
            <h3 className={styles.bannerHeading}>
              Start Learning Today. Build Skills for Tomorrow.
            </h3>
            <p className={styles.bannerDescription}>
              Explore free introductory courses designed to help you understand in-demand technologies, develop practical knowledge and take your first step towards a career in technology.
            </p>
          </div>

          <div className={styles.bannerActionCol}>
            <a href="#free-paths-heading" className={styles.bannerCta}>
              <span>Explore Free Courses</span>
              <ArrowRight size={15} strokeWidth={2.2} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
