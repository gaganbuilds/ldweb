import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart2, Clock, ArrowRight } from 'lucide-react';
import { programsData, internshipsData } from '../data/programsData';
import styles from './FreeLearningPaths.module.css';

const CATEGORIES = ['All Free Courses', 'AI', 'Development', 'Automation'];

export const COURSES = [
  {
    id: 'introduction-to-artificial-intelligence',
    title: 'Introduction to Artificial Intelligence',
    category: 'AI',
    duration: programsData['generative-ai'].duration,
    description:
      'Explore the fundamentals of Artificial Intelligence, understand how intelligent systems work and discover practical AI applications.',
    badge: 'FREE COURSE',
    badgeTone: 'green',
    href: '/courses/introduction-to-artificial-intelligence',
    available: true
  },
  {
    id: 'introduction-to-python-programming',
    title: 'Introduction to Python Programming',
    category: 'Development',
    duration: programsData['python'].duration,
    description:
      'Learn Python fundamentals, write your first programs and build a strong foundation in programming.',
    badge: 'BEGINNER FRIENDLY',
    badgeTone: 'blue',
    href: '/courses/introduction-to-python-programming',
    available: true
  },
  {
    id: 'introduction-to-full-stack-development',
    title: 'Introduction to Full Stack Development',
    category: 'Development',
    duration: programsData['full-stack-development'].duration,
    description:
      'Discover frontend and backend development, understand how modern web applications work and build your development foundation.',
    badge: 'FREE COURSE',
    badgeTone: 'green',
    href: '/courses/introduction-to-full-stack-development',
    available: true
  },
  {
    id: 'introduction-to-java-programming',
    title: 'Introduction to Java Programming',
    category: 'Development',
    duration: internshipsData['java'].duration,
    description:
      'Understand Java fundamentals, object-oriented programming and the concepts behind building software applications.',
    badge: 'FREE COURSE',
    badgeTone: 'green',
    href: '/courses/introduction-to-java-programming',
    available: true
  },
  {
    id: 'introduction-to-ai-automation',
    title: 'Introduction to AI Automation',
    category: 'Automation',
    duration: '1-2 Months',
    description:
      'Discover how AI-powered automation works and learn to create intelligent workflows that simplify repetitive tasks.',
    badge: 'FREE COURSE',
    badgeTone: 'green',
    href: '/courses/introduction-to-ai-automation',
    available: true
  }
];

export default function FreeLearningPaths({
  courses = COURSES,
  categories = CATEGORIES
}) {
  const [activeCategory, setActiveCategory] = useState(categories[0] || 'All Free Courses');

  const filteredCourses =
    activeCategory === categories[0]
      ? courses
      : courses.filter((course) => course.category === activeCategory);

  return (
    <section className={styles.section} aria-labelledby="free-paths-heading">
      <div className={styles.container}>
        <h2 id="free-paths-heading" className={styles.heading}>
          Free Path for Every Goal
        </h2>

        <div className={styles.controlsRow}>
          <div className={styles.tabsList} role="tablist" aria-label="Course categories">
            {categories.map((category) => {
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

          <Link to="/courses" className={styles.exploreAllBtn}>
            <span>Explore All Free Courses</span>
            <ArrowRight size={15} strokeWidth={2.2} />
          </Link>
        </div>

        <div className={styles.cardsGrid} role="tabpanel">
          {filteredCourses.map((course) => (
            <Link key={course.id} to={course.href} className={styles.card} style={{ textDecoration: 'none' }}>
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

                <span className={styles.detailsLink}>
                  <span>See Details</span>
                  <ArrowRight size={15} strokeWidth={2.2} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
