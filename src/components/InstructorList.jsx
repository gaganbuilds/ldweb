import { Users } from 'lucide-react';
import styles from './CourseCurriculumSection.module.css';

export default function InstructorList({ instructors = [] }) {
  if (!instructors.length) return null;

  return (
    <div className={styles.instructorGroup}>
      <div className={styles.subHeader}>
        <Users size={15} strokeWidth={2.2} className={styles.sidebarIcon} aria-hidden="true" />
        <h4 className={styles.subTitle}>Instructors</h4>
      </div>

      <ul className={styles.peopleList}>
        {instructors.map((person) => (
          <li key={person.id || person.name} className={styles.personRow}>
            {person.photo ? (
              <img
                src={person.photo}
                alt={person.name}
                className={styles.personAvatarImg}
                loading="lazy"
              />
            ) : (
              <div
                className={styles.personAvatarFallback}
                aria-label={`${person.name} avatar`}
              >
                {person.initials}
              </div>
            )}
            <div className={styles.personMeta}>
              <div className={styles.personName}>{person.name}</div>
              {person.role && <div className={styles.personRole}>{person.role}</div>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
