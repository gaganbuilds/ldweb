import CurriculumModule from './CurriculumModule';
import styles from './CourseCurriculumSection.module.css';

export default function CourseOutline({ modules = [], onStartCourse }) {
  if (!modules.length) return null;

  return (
    <div className={styles.outlineBlock}>
      <p className={styles.eyebrow}>CURRICULUM</p>
      <h2 className={styles.sectionHeading}>Course outline</h2>

      <div className={styles.modulesStack}>
        {modules.map((mod, idx) => (
          <CurriculumModule
            key={mod.number || idx}
            moduleItem={mod}
            defaultExpanded={idx === 0}
            onStartCourse={onStartCourse}
          />
        ))}
      </div>
    </div>
  );
}
