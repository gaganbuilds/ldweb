import { GitBranch, Award } from 'lucide-react';
import { Link } from 'react-router-dom';
import styles from './CourseCurriculumSection.module.css';

export default function LearningTracks({ tracks = [] }) {
  if (!tracks.length) return null;

  return (
    <div className={styles.sidebarCard}>
      <div className={styles.sidebarHeader}>
        <GitBranch size={16} strokeWidth={2.2} className={styles.sidebarIcon} aria-hidden="true" />
        <h3 className={styles.sidebarTitle}>In the Following Tracks</h3>
      </div>

      <ul className={styles.tracksList}>
        {tracks.map((track) => (
          <li key={track.title} className={styles.trackItem}>
            <Link to={track.href} className={styles.trackLink}>
              {track.title}
            </Link>
            {track.certified && (
              <span className={styles.certBadge}>
                <Award size={11} strokeWidth={2.3} aria-hidden="true" />
                <span>CERTIFICATION</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
