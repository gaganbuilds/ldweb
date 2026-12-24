import { useState } from 'react';
import { BarChart2, Clock, ArrowRight } from 'lucide-react';
import { programsData, internshipsData } from '../data/programsData';
import styles from './FreeLearningPaths.module.css';

const CATEGORIES = ['All Free Courses', 'AI', 'Development', 'Automation'];

export const COURSES = [
  {
    id: programsData['generative-ai'].id,
    title: 'Introduction to Artificial Intelligence',
    category: 'AI',
    duration: programsData['generative-ai'].duration,
    description:
      'Explore the fundamentals of Artificial Intelligence, understand how intelligent systems work and discover practical AI applications.',
    badge: 'FREE COURSE',
    badgeTone: 'green',
    href: `/programs/${programsData['generative-ai'].id}`,
    available: true
  },
  {
    id: programsData['python'].id,
    title: 'Introduction to Python Programming',
    category: 'Development',
    duration: programsData['python'].duration,
    description:
      'Learn Python fundamentals, write your first programs and build a strong foundation in programming.',
    badge: 'BEGINNER FRIENDLY',
    badgeTone: 'blue',
    href: `/programs/${programsData['python'].id}`,
    available: true
  },
  {
    id: programsData['full-stack-development'].id,
    title: 'Introduction to Full Stack Development',
    category: 'Development',
    duration: programsData['full-stack-development'].duration,
    description:
      'Discover frontend and backend development, understand how modern web applications work and build your development foundation.',
    badge: 'FREE COURSE',
    badgeTone: 'green',
    href: `/programs/${programsData['full-stack-development'].id}`,
    available: true
  },
  {
    id: internshipsData['java'].id,
    title: 'Introduction to Java Programming',
    category: 'Development',
    duration: internshipsData['java'].duration,
    description:
      'Understand Java fundamentals, object-oriented programming and the concepts behind building software applications.',
    badge: 'FREE COURSE',
    badgeTone: 'green',
    href: `/internships/${internshipsData['java'].id}`,
    available: true
  },
  {
    id: 'ai-automation',
    title: 'Introduction to AI Automation',
    category: 'Automation',
    duration: null,
    description:
      'Discover how AI-powered automation works and learn to create intelligent workflows that simplify repetitive tasks.',
    badge: 'FREE COURSE',
    badgeTone: 'green',
    href: null,
    available: false
  }
];

export default function FreeLearningPaths() {
  const [activeCategory, setActiveCategory] = useState('All Free Courses');

  const filteredCourses =
    activeCategory === 'All Free Courses'
      ? COURSES
      : COURSES.filter((course) => course.category === activeCategory);

  return (
    <section className={styles.section} aria-labelledby="free-paths-heading">
      <div className={styles.container}>
        <h2 id="free-paths-heading" className={styles.heading}>
          Free Path for Every Goal
        </h2>

        <div className={styles.controlsRow}>
          <div className={styles.tabsList} role="tablist" aria-label="Course categories">
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`${styles.tabButton} ${isActive ? styles.tabActive : ''}`}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <a href="/programs/python" className={styles.exploreAllBtn}>
            <span>Explore All Free Courses</span>
            <ArrowRight size={15} strokeWidth={2.2} />
          </a>
        </div>

        <div className={styles.cardsGrid} role="tabpanel">
          {filteredCourses.map((course) => (
            <article key={course.id} className={styles.card}>
              <div className={styles.cardBody}>
                <h3 className={styles.cardTitle}>{course.title}</h3>

                <div className={styles.metaRow}>
                  <span className={styles.metaItem}>
                    <BarChart2 size={14} strokeWidth={2} aria-hidden="true" />
                    <span>{course.category}</span>
                  </span>
                  {course.duration && (
                    <span className={styles.metaItem}>
                      <Clock size={14} strokeWidth={2} aria-hidden="true" />
                      <span>{course.duration}</span>
                    </span>
                  )}
                </div>

                <p className={styles.cardDescription}>{course.description}</p>
              </div>

              <div className={styles.cardFooter}>
                <span
                  className={`${styles.badge} ${
                    course.badgeTone === 'blue' ? styles.badgeBlue : styles.badgeGreen
                  }`}
                >
                  {course.badge}
                </span>

                {course.available && course.href ? (
                  <a href={course.href} className={styles.detailsLink}>
                    <span>See Details</span>
                    <ArrowRight size={15} strokeWidth={2.2} />
                  </a>
                ) : (
                  <span className={styles.unavailableLabel}>Coming Soon</span>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
