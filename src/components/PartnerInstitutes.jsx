import { useMemo } from 'react';
import styles from './PartnerInstitutes.module.css';
import AccreditationCard from './AccreditationCard';

// Automatically import all logos from the assets folder at build time
const logoModules = import.meta.glob('../assets/companies-logos/*.{png,jpg,jpeg,svg,webp}', {
  eager: true,
  import: 'default'
});

export default function PartnerInstitutes() {
  const partnerLogos = useMemo(() => {
    return Object.entries(logoModules).map(([path, src]) => {
      const filename = path.split('/').pop();
      const name = filename.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      return {
        id: filename,
        name,
        src
      };
    });
  }, []);

  if (!partnerLogos || partnerLogos.length === 0) {
    return null;
  }

  return (
    <section className={styles.partnerSection} aria-labelledby="industry-leaders-heading">
      <div className={styles.container}>
        <div className={styles.layoutGrid}>
          {/* Left Column (26%): Industry Opportunities */}
          <div className={styles.leftColumn}>
            <p className={styles.eyebrow}>INDUSTRY CONNECTIONS</p>
            <h2 id="industry-leaders-heading" className={styles.heading}>
              Opportunities with Industry Leaders
            </h2>
            <p className={styles.description}>
              Connect your learning with the real world. Explore opportunities to develop industry-relevant skills, work on practical projects and build experience aligned with the expectations of leading organizations.
            </p>
            <a href="/careers" className={styles.ctaButton}>
              Explore Opportunities &rarr;
            </a>
          </div>

          {/* Middle Column (48%): Company Logo Grid */}
          <div className={styles.middleColumn} aria-label="Industry partner logos">
            <div className={styles.logoGrid}>
              {partnerLogos.map((logo) => (
                <div key={logo.id} className={styles.logoItem}>
                  <img
                    src={logo.src}
                    alt={logo.name}
                    className={styles.logoImage}
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Right Column (26%): Recognized & Certified */}
          <div className={styles.rightColumn}>
            <AccreditationCard />
          </div>
        </div>
      </div>
    </section>
  );
}
