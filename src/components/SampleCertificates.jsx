import styles from './SampleCertificates.module.css';

export const SAMPLE_CERTIFICATES = [
  {
    id: 'python-cert',
    program: 'Python Programming Certification',
    statement: 'has successfully completed the hands-on program in Python Programming, covering core syntax, data structures, and problem solving.',
    accent: '#16A34A'
  },
  {
    id: 'ds-cert',
    program: 'Data Science Certification',
    statement: 'has successfully completed the Data Science Certification, demonstrating proficiency in data analysis, visualization, and statistical modeling.',
    accent: '#0EA5E9'
  },
  {
    id: 'ml-cert',
    program: 'Machine Learning Certification',
    statement: 'has successfully completed the Machine Learning Certification, building and evaluating predictive models on real-world datasets.',
    accent: '#16A34A'
  },
  {
    id: 'ai-cert',
    program: 'Artificial Intelligence Certification',
    statement: 'has successfully completed the Artificial Intelligence Certification, applying modern AI workflows and intelligent systems.',
    accent: '#0EA5E9'
  }
];

export function CertificateCard({ certificate }) {
  return (
    <div className={styles.certificatePaper}>
      <div className={styles.innerBorder}>
        <div className={styles.topRow}>
          <span className={styles.orgName}>LearnDepth Academy</span>
          <span
            className={styles.accentTag}
            style={{ backgroundColor: certificate.accent }}
          >
            VERIFIED SAMPLE
          </span>
        </div>

        <div className={styles.centerBlock}>
          <p className={styles.certHeading}>CERTIFICATE OF COMPLETION</p>
          <p className={styles.presentedTo}>This is proudly presented to</p>
          <p className={styles.studentName}>Student Name</p>
          <p className={styles.programName}>{certificate.program}</p>
          <p className={styles.statement}>{certificate.statement}</p>
        </div>

        <div className={styles.bottomRow}>
          <div className={styles.metaGroup}>
            <span className={styles.metaLabel}>Issue Date: DD Month YYYY</span>
            <span className={styles.metaLabel}>Certificate ID: LD-CERT-XXXX</span>
          </div>
          <div className={styles.signatureBlock}>
            <div className={styles.signatureLine} />
            <span className={styles.signatureLabel}>LearnDepth Academy</span>
          </div>
        </div>
      </div>
    </div>
  );
}
