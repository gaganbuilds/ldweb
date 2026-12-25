import React from 'react';
import SEOHead from '../components/SEOHead';
import { buildOrganizationSchema } from '../utils/schemaBuilders';
import CareersHero from '../components/CareersHero';
import CareersMissionSection from '../components/CareersMissionSection';
import JobCategoriesSection from '../components/JobCategoriesSection';
import JobListings from '../components/JobListings';
import Footer from '../components/Footer';
import styles from './Careers.module.css';

export default function Careers() {
  return (
    <div style={{ backgroundColor: '#ffffff', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <SEOHead 
        title="Careers at LearnDepth Academy | Jobs & Opportunities"
        description="Explore job opportunities and careers at LearnDepth Academy. Join our team to help build the future of technology education and career development."
        canonicalUrl="https://www.learndepthacademy.com/careers"
        schema={buildOrganizationSchema()}
      />
      <main style={{ flexGrow: 1 }}>
        <CareersHero />
        <CareersMissionSection />
        <section className={styles.jobsWorkspace} id="open-positions" aria-label="Explore jobs and opportunities">
          <div className={styles.jobsContainer}>
            <div className={styles.categoriesCol}>
              <JobCategoriesSection layout="vertical" />
            </div>
            <div className={styles.listingsCol}>
              <JobListings embedded />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
