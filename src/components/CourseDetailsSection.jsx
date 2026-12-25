import CourseDescription from './CourseDescription';
import CourseEnrollmentCTA from './CourseEnrollmentCTA';
import LearningOutcomes from './LearningOutcomes';
import CoursePrerequisites from './CoursePrerequisites';
import ToolsYouWillLearn from './ToolsYouWillLearn';
import CorporateTrainingCard from './CorporateTrainingCard';
import styles from './CourseDetailsSection.module.css';

export default function CourseDetailsSection({ course, onStartCourse }) {
  return (
    <section className={styles.section} aria-label="Course details and tools">
      <div className={styles.container}>
        <div className={styles.layoutGrid}>
          {/* Left Column (~68%) */}
          <div className={styles.leftColumn}>
            <CourseDescription
              introHeading={course.introHeading}
              detailedDescription={course.detailedDescription}
            />

            <CourseEnrollmentCTA onStartCourse={onStartCourse} />

            <LearningOutcomes outcomes={course.learningOutcomes} />

            <CoursePrerequisites prerequisites={course.prerequisites} />
          </div>

          {/* Right Column (~32%) */}
          <aside className={styles.rightColumn} aria-label="Course tools and corporate training">
            <ToolsYouWillLearn tools={course.tools} />
            <CorporateTrainingCard />
          </aside>
        </div>
      </div>
    </section>
  );
}
