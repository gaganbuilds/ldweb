import { Phone, Mail, MessageCircle, Globe } from 'lucide-react';
import { UPCOMING_BATCHES } from './UpcomingBatches';
import styles from './Footer.module.css';

const COMPANY_LINKS = [
  { label: 'About Us', href: '/about' },
  { label: 'Careers', href: '/careers' },
  { label: 'Partner With Us', href: '/hire-from-us' },
  { label: 'Corporate Training', href: '/hire-from-us' },
  { label: 'Verify Certificates', href: '/verify-certificate' },
  { label: 'CodeDepth', href: 'https://codedepth.site', external: true }
];

const LEARN_LINKS = [
  { label: 'Free Courses', href: '/#free-paths-heading' },
  { label: 'Learning Paths', href: '/#learning-path-heading' },
  { label: 'Programs', href: '/programs' },
  { label: 'Python Bootcamp', href: '/python-bootcamp' },
  { label: 'Data Science', href: '/data-science' },
  { label: 'Campus Ambassador', href: '/campus-ambassador' }
];

const INTERNSHIP_LINKS = [
  { label: 'Artificial Intelligence', href: '/internships/ai' },
  { label: 'Machine Learning', href: '/internships/machine-learning' },
  { label: 'Data Science', href: '/internships/data-science' },
  { label: 'Python Development', href: '/internships/python' },
  { label: 'Web Development', href: '/internships/web-development' },
  { label: 'App Development', href: '/internships/app-development' },
  { label: 'Java Development', href: '/internships/java' },
  { label: 'Sales & Marketing', href: '/internships/sales-marketing' }
];

const TECHNOLOGY_LINKS = [
  { label: 'Python Courses', href: '/programs/python' },
  { label: 'Generative AI Courses', href: '/programs/generative-ai' },
  { label: 'Machine Learning Courses', href: '/programs/machine-learning' },
  { label: 'Data Science Courses', href: '/programs/data-science' },
  { label: 'Full Stack Development', href: '/programs/full-stack-development' },
  { label: 'DSA & Problem Solving', href: '/programs/dsa' }
];

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={styles.footerRoot}>
      {/* TOP CTA SECTION — Hero-matching Emerald Grid */}
      <div className={styles.ctaBanner}>
        <div className={styles.heroGridOverlay} aria-hidden="true" />
        <div className={styles.ctaContainer}>
          <div className={styles.ctaLeft}>
            <h2 className={styles.ctaHeading}>
              Join the LearnDepth Learning Community
            </h2>
            <p className={styles.ctaSubtext}>
              Learn practical technology skills, build real-world projects and prepare for the future of AI and emerging technologies.
            </p>
            <p className={styles.trustLine}>
              LearnDepth Academy LLP &middot; Mysuru, India
            </p>
          </div>

          <div className={styles.contactCard}>
            <h3 className={styles.cardTitle}>Let&apos;s Connect with LearnDepth</h3>
            <p className={styles.cardDesc}>
              Have questions about our courses, internships or corporate training? We&apos;d love to hear from you.
            </p>

            <div className={styles.cardActions}>
              <a href="tel:+919980855683" className={styles.callBtn}>
                <Phone size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>Call Us &middot; +91 9980855683</span>
              </a>

              <div className={styles.orDivider} aria-hidden="true">
                <span>or</span>
              </div>

              <a href="mailto:learndepthacademy@gmail.com" className={styles.emailBtn}>
                <Mail size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>Email Us</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER NAVIGATION — Multi-Column Layout */}
      <div className={styles.footerBody}>
        <div className={styles.footerContainer}>
          <div className={styles.navGrid}>
            {/* Column 1: COMPANY */}
            <div className={styles.navCol}>
              <h4 className={styles.colTitle}>COMPANY</h4>
              <ul className={styles.linkList}>
                {COMPANY_LINKS.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className={styles.footerLink}
                      target={link.external ? '_blank' : undefined}
                      rel={link.external ? 'noopener noreferrer' : undefined}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 2: LEARN */}
            <div className={styles.navCol}>
              <h4 className={styles.colTitle}>LEARN</h4>
              <ul className={styles.linkList}>
                {LEARN_LINKS.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className={styles.footerLink}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: INTERNSHIP DOMAINS */}
            <div className={styles.navCol}>
              <h4 className={styles.colTitle}>INTERNSHIP DOMAINS</h4>
              <ul className={styles.linkList}>
                {INTERNSHIP_LINKS.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className={styles.footerLink}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: TECHNOLOGIES */}
            <div className={styles.navCol}>
              <h4 className={styles.colTitle}>TECHNOLOGIES</h4>
              <ul className={styles.linkList}>
                {TECHNOLOGY_LINKS.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className={styles.footerLink}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 5: UPCOMING BATCHES */}
            <div className={styles.navCol}>
              <h4 className={styles.colTitle}>UPCOMING BATCHES</h4>
              <ul className={styles.linkList}>
                {UPCOMING_BATCHES.map((batch) => (
                  <li key={batch.id}>
                    <a href="/#upcoming-batches-heading" className={styles.footerLink}>
                      {batch.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* BOTTOM BRANDING & CONTACT SECTION */}
          <div className={styles.brandBar}>
            <div className={styles.brandLeft}>
              <a href="/" className={styles.brandLogo}>
                <img
                  src="/images/logold.png"
                  alt="LearnDepth Academy"
                  className={styles.footerLogoImg}
                />
              </a>

              <div className={styles.socialIcons}>
                <a
                  href="https://wa.me/919980855683"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialBtn}
                  aria-label="LearnDepth Academy WhatsApp"
                >
                  <MessageCircle size={17} />
                </a>
                <a
                  href="https://codedepth.site"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialBtn}
                  aria-label="CodeDepth Platform"
                >
                  <Globe size={17} />
                </a>
                <a
                  href="mailto:learndepthacademy@gmail.com"
                  className={styles.socialBtn}
                  aria-label="Email LearnDepth Academy"
                >
                  <Mail size={17} />
                </a>
                <a
                  href="tel:+919980855683"
                  className={styles.socialBtn}
                  aria-label="Call LearnDepth Academy"
                >
                  <Phone size={17} />
                </a>
              </div>
            </div>

            <div className={styles.addressRight}>
              <p className={styles.addressText}>
                LearnDepth Academy LLP &middot; #527, 8th Main Road, Mahadeshwara Badavane Layout, Metagalli, Mysuru - 570016, Karnataka, India
              </p>
            </div>
          </div>

          {/* COPYRIGHT & LEGAL BAR */}
          <div className={styles.legalBar}>
            <div className={styles.legalLinks}>
              <a href="/terms" className={styles.legalLink}>Terms &amp; Conditions</a>
              <a href="/privacy" className={styles.legalLink}>Privacy Policy</a>
              <a href="/refund" className={styles.legalLink}>Refund Policy</a>
            </div>
            <p className={styles.copyright}>
              &copy; {currentYear} LearnDepth Academy LLP. All Rights Reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
