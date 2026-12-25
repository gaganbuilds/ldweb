import styles from './CareersMissionSection.module.css';

export default function CareersMissionSection() {
  return (
    <section className={styles.section} aria-labelledby="careers-mission-heading">
      <div className={styles.container}>
        <h2 id="careers-mission-heading" className={styles.heading}>
          Help everyone grow their technology skills
        </h2>

        <div className={styles.columnsGrid}>
          <div className={styles.column}>
            <h3 className={styles.colHeading}>Be a part of impactful work</h3>
            <p className={styles.colText}>
              At LearnDepth, we believe technology education should create real opportunities. Work on meaningful projects, contribute to practical solutions and help build initiatives that connect learning with industry.
            </p>
          </div>

          <div className={styles.column}>
            <h3 className={styles.colHeading}>Grow with a supportive team</h3>
            <p className={styles.colText}>
              Collaborate with passionate learners, developers, mentors and industry professionals. Share ideas, learn continuously and grow through real-world experiences in a supportive environment.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
