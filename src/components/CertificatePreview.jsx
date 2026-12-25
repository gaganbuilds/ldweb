import styles from './CertificatePreview.module.css';

export default function CertificatePreview({ courseName = 'Python Full Stack Development' }) {
  return (
    <div className={styles.previewWrapper} aria-label="Sample LearnDepth Academy Certificate Preview">
      <div className={styles.certificateCard}>
        <div className={styles.leftBorderAccent} aria-hidden="true" />
        <div className={styles.rightGoldRibbon} aria-hidden="true">
          <div className={styles.sealBadge}>
            <div className={styles.sealInner}>
              <span className={styles.sealTop}>SAMPLE</span>
              <span className={styles.sealMark}>LD</span>
              <span className={styles.sealBottom}>VERIFIED</span>
            </div>
          </div>
          <div className={styles.verifyStub}>
            <span className={styles.verifyText}>SAMPLE PREVIEW</span>
            <div className={styles.miniGrid} aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>

        <span className={styles.watermark} aria-hidden="true">
          SAMPLE
        </span>

        <div className={styles.contentArea}>
          <div className={styles.brandHeader}>
            <div className={styles.logoPill}>
              <img
                src="/images/logold.png"
                alt="LearnDepth Academy"
                className={styles.certLogo}
              />
            </div>
          </div>

          <div className={styles.titleBlock}>
            <p className={styles.certTitle}>CERTIFICATE</p>
            <p className={styles.certSubtitle}>OF COMPLETION</p>
          </div>

          <div className={styles.recipientBlock}>
            <p className={styles.presentedTo}>Presented to</p>
            <p className={styles.studentName}>Student Name</p>
            <p className={styles.completionCopy}>For successfully completing the course</p>
            <p className={styles.courseName}>{courseName}</p>
            <p className={styles.completionDate}>Completed on DD Month YYYY</p>
          </div>

          <div className={styles.signatureRow}>
            <div className={styles.signatureBlock}>
              <div className={styles.signatureLine} />
              <span className={styles.signatureName}>Authorized Signatory</span>
              <span className={styles.signatureRole}>LearnDepth Academy</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
