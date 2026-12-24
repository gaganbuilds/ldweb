import { Clock, Layers, ArrowRight } from 'lucide-react';
import { programsData } from '../data/programsData';
import styles from './CareerLearningPaths.module.css';

export const CAREER_PATHS = [
  {
    id: 'full-stack-development',
    title: 'Python Full Stack Developer',
    description:
      'Build your Python programming, backend development and frontend skills to create complete web applications and become a job-ready full stack developer.',
    duration: programsData['full-stack-development'].duration,
    mode: programsData['full-stack-development'].mode,
    href: `/programs/${programsData['full-stack-development'].id}`,
    accentColor: '#F59E0B',
    endpointColor: '#D5EE69'
  },
  {
    id: 'data-analyst',
    title: 'Data Analyst',
    description:
      'Learn Python, SQL, data visualization and analytics to transform raw data into meaningful business insights and decisions.',
    duration: programsData['data-science'].duration,
    mode: programsData['data-science'].mode,
    href: `/programs/${programsData['data-science'].id}`,
    accentColor: '#10B981',
    endpointColor: '#D5EE69'
  },
  {
    id: 'generative-ai',
    title: 'AI Engineer — Generative AI & Agentic AI',
    description:
      'Explore artificial intelligence, large language models, Generative AI and AI agents to build intelligent real-world applications.',
    duration: programsData['generative-ai'].duration,
    mode: programsData['generative-ai'].mode,
    href: `/programs/${programsData['generative-ai'].id}`,
    accentColor: '#38BDF8',
    endpointColor: '#EF4444'
  },
  {
    id: 'machine-learning',
    title: 'Machine Learning & Data Science',
    description:
      'Develop practical skills in data analysis, statistics, machine learning and predictive modelling through hands-on projects.',
    duration: programsData['machine-learning'].duration,
    mode: programsData['machine-learning'].mode,
    href: `/programs/${programsData['machine-learning'].id}`,
    accentColor: '#22C55E',
    endpointColor: '#D5EE69'
  }
];

function RoadmapSvg({ accentColor, endpointColor }) {
  return (
    <svg
      className={styles.roadmapSvg}
      viewBox="0 0 64 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M20 12 L46 34 L18 58 L48 82 L22 108"
        stroke={accentColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="12" r="4" fill="#0B1626" stroke={accentColor} strokeWidth="2" />
      <circle cx="46" cy="34" r="4" fill="#0B1626" stroke={accentColor} strokeWidth="2" />
      <circle cx="18" cy="58" r="4" fill="#0B1626" stroke={accentColor} strokeWidth="2" />
      <circle cx="48" cy="82" r="4" fill="#0B1626" stroke={accentColor} strokeWidth="2" />
      <circle cx="22" cy="108" r="6" fill={endpointColor} />
    </svg>
  );
}

export default function CareerLearningPaths() {
  return (
    <section className={styles.section} aria-labelledby="career-paths-heading">
      <div className={styles.container}>
        <header className={styles.headerRow}>
          <h2 id="career-paths-heading" className={styles.heading}>
            Follow a learning path to
            <br />
            the career you want<span className={styles.headingDot}>.</span>
          </h2>

          <a href="/programs" className={styles.exploreBtn}>
            <span>Explore All Learning Paths</span>
            <ArrowRight size={15} strokeWidth={2.2} />
          </a>
        </header>

        <div className={styles.cardsGrid}>
          {CAREER_PATHS.map((path) => (
            <a key={path.id} href={path.href} className={styles.card}>
              <div className={styles.roadmapCol}>
                <RoadmapSvg
                  accentColor={path.accentColor}
                  endpointColor={path.endpointColor}
                />
              </div>

              <div className={styles.contentCol}>
                <span className={styles.roleLabel}>ROLE PATH</span>
                <h3 className={styles.cardTitle}>{path.title}</h3>
                <p className={styles.cardDesc}>{path.description}</p>

                <div className={styles.metaRow}>
                  <span className={styles.metaItem}>
                    <Clock size={13} strokeWidth={2} aria-hidden="true" />
                    <span>{path.duration}</span>
                  </span>
                  <span className={styles.metaItem}>
                    <Layers size={13} strokeWidth={2} aria-hidden="true" />
                    <span>{path.mode}</span>
                  </span>
                </div>

                <div className={styles.openPathRow}>
                  <span className={styles.openPathText}>Open the path</span>
                  <span className={styles.openArrowCircle} aria-hidden="true">
                    <ArrowRight size={14} strokeWidth={2.4} />
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
