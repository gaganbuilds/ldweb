import { UserCog } from 'lucide-react';
import CourseOutline from './CourseOutline';
import CertificateShowcase from './CertificateShowcase';
import LearningTracks from './LearningTracks';
import InstructorList from './InstructorList';
import CollaboratorList from './CollaboratorList';
import CourseResources from './CourseResources';
import CourseTopics from './CourseTopics';
import styles from './CourseCurriculumSection.module.css';

export default function CourseCurriculumSection({ course, onStartCourse }) {
  return (
    <section className={styles.section} aria-label="Course curriculum, certificate and instructors">
      <div className={styles.container}>
        <div className={styles.layoutGrid}>
          {/* Left Column (~68%) */}
          <div className={styles.leftColumn}>
            <CourseOutline
              modules={course.modules}
              onStartCourse={onStartCourse}
            />

            <CertificateShowcase
              courseName={course.certificate.courseName}
              onEnroll={onStartCourse}
            />
          </div>

          {/* Right Sidebar (~32%) */}
          <aside className={styles.rightColumn} aria-label="Learning tracks, instructors and resources">
            <LearningTracks tracks={course.tracks} />

            <div className={styles.sidebarCard}>
              <div className={styles.sidebarHeader}>
                <UserCog size={16} strokeWidth={2.2} className={styles.sidebarIcon} aria-hidden="true" />
                <h3 className={styles.sidebarTitle}>Delivered By</h3>
              </div>

              <InstructorList instructors={course.instructors} />
              <CollaboratorList collaborators={course.collaborators} />
            </div>

            <CourseResources resources={course.resources} />

            <CourseTopics topics={course.topics} />
          </aside>
        </div>
      </div>
    </section>
  );
}
