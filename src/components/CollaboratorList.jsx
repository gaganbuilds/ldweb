import { UserCheck } from 'lucide-react';
import styles from './CourseCurriculumSection.module.css';

export default function CollaboratorList({ collaborators = [] }) {
  if (!collaborators || collaborators.length === 0) return null;

  return (
    <div className={styles.collaboratorGroup}>
      <div className={styles.subHeader}>
        <UserCheck size={15} strokeWidth={2.2} className={styles.sidebarIcon} aria-hidden="true" />
        <h4 className={styles.subTitle}>Collaborators</h4>
      </div>

      <ul className={styles.peopleList}>
        {collaborators.map((person) => (
          <li key={person.id || person.name} className={styles.personRow}>
            {person.photo ? (
              <img
                src={person.photo}
                alt={person.name}
                className={styles.personAvatarSmallImg}
                loading="lazy"
              />
            ) : (
              <div
                className={styles.personAvatarSmallFallback}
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
