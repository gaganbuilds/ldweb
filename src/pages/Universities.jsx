import { useState } from 'react';
import {
  ArrowRight,
  Phone,
  GraduationCap,
  Users,
  MessageSquare,
  Sliders,
  Rocket,
  Cpu,
  Layers,
  Briefcase,
  Code2,
  Plus,
  Minus,
  CheckCircle2
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SEOHead from '../components/SEOHead';
import UniversityPartnershipForm from '../components/UniversityPartnershipForm';
import { testimonialService } from '../admin/services/testimonialService';
import { useSupabaseQuery } from '../hooks/useSupabaseQuery';
import {
  TECH_STRIP,
  PROCESS_STEPS,
  AUDIENCE_CARDS,
  UNIVERSITY_FAQS
} from '../data/universitiesData';
import heroPartnershipImg from '../assets/univ-partnership-hero.jpg';
import featureSkillsImg from '../assets/univ-feature-1-skills.jpg';
import featureProgressImg from '../assets/univ-feature-2-progress.jpg';
import featureCareerImg from '../assets/univ-feature-3-career.jpg';
import featureProjectsImg from '../assets/univ-feature-4-projects.jpg';
import featureFacultyImg from '../assets/univ-feature-5-faculty.jpg';
import msmeLogo from '../assets/msme.png';
import isoLogo from '../assets/iso.png';
import styles from './Universities.module.css';

const STEP_ICONS = [Users, MessageSquare, Sliders, Rocket];

const IMPACT_HIGHLIGHTS = [
  {
    icon: Code2,
    title: 'Practical Learning',
    subtitle: 'Hands-on exercises & guided coding'
  },
  {
    icon: Cpu,
    title: 'Emerging Technology Domains',
    subtitle: 'AI, Generative AI, ML & Full Stack'
  },
  {
    icon: Layers,
    title: 'Industry-Oriented Projects',
    subtitle: 'Real-world problem solving'
  },
  {
    icon: Briefcase,
    title: 'Career Development',
    subtitle: 'Internships & career readiness'
  }
];

export default function Universities() {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const { data: testimonialsData } = useSupabaseQuery(
    testimonialService.getPublicTestimonials,
    [],
    { retries: 2, initialData: [] }
  );
  const testimonials = Array.isArray(testimonialsData) ? testimonialsData.slice(0, 3) : [];

  const scrollToForm = (e) => {
    e?.preventDefault();
    document.getElementById('university-partnership-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className={styles.pageRoot}>
      <SEOHead
        title="LearnDepth for Universities | Institutional AI & Tech Training Partnerships"
        description="Partner with LearnDepth Academy to bring practical AI, Data Science, Machine Learning and software development training to your university or college campus."
        canonicalUrl="https://www.learndepthacademy.com/universities"
      />

      {/* SECTION 1 — HERO + INTEGRATED NAVBAR */}
      <div className={styles.heroWrapper}>
        <div className={styles.heroGridOverlay} aria-hidden="true" />
        <Navbar variant="home" />

        <section className={styles.heroSection} aria-labelledby="universities-hero-heading">
          <div className={styles.heroContainer}>
            <div className={styles.heroLeft}>
              <p className={styles.heroEyebrow}>
                LEARNDEPTH ACADEMY | UNIVERSITY PARTNERSHIPS
              </p>

              <h1 id="universities-hero-heading" className={styles.heroHeading}>
                Empower Your Students with Practical{' '}
                <span className={styles.heroHighlight}>AI &amp; Technology Skills</span>
              </h1>

              <p className={styles.heroDesc}>
                Partner with LearnDepth Academy to bring industry-oriented AI, Data Science, Machine Learning and software development education directly to your institution. Help your students gain practical skills, work on real-world projects and prepare for opportunities in the technology industry.
              </p>

              <div className={styles.audienceOptions}>
                <span className={styles.audiencePill}>
                  <GraduationCap size={14} aria-hidden="true" />
                  <span>For University Administrators</span>
                </span>
                <span className={styles.audiencePill}>
                  <Users size={14} aria-hidden="true" />
                  <span>For Faculty &amp; Placement Teams</span>
                </span>
              </div>

              <div className={styles.heroCtas}>
                <a
                  href="#university-partnership-form"
                  onClick={scrollToForm}
                  className={styles.primaryHeroBtn}
                >
                  <span>Partner With LearnDepth</span>
                  <ArrowRight size={16} strokeWidth={2.2} />
                </a>

                <a href="tel:+919980855683" className={styles.secondaryHeroBtn}>
                  <Phone size={15} strokeWidth={2} />
                  <span>Request a Call</span>
                </a>
              </div>

              <div className={styles.techStrip}>
                <span className={styles.techStripLabel}>CORE TRAINING DOMAINS:</span>
                <div className={styles.techTags}>
                  {TECH_STRIP.map((tech) => (
                    <span key={tech} className={styles.techTag}>
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className={styles.heroRight}>
              <div className={styles.heroImageFrame}>
                <img
                  src={heroPartnershipImg}
                  alt="Industry technologies bridged with university students collaborating on laptops"
                  className={styles.heroImage}
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      <main>
        {/* SECTION 2 — HOW DOES IT WORK? */}
        <section className={styles.processSection} aria-labelledby="how-it-works-heading">
          <div className={styles.container}>
            <header className={styles.sectionHeader}>
              <h2 id="how-it-works-heading" className={styles.darkHeading}>
                How Does a University Partnership Work?
              </h2>
              <p className={styles.darkSubtext}>
                A simple process to bring practical technology education to your campus.
              </p>
            </header>

            <div className={styles.stepsGrid}>
              {PROCESS_STEPS.map((item, idx) => {
                const IconComp = STEP_ICONS[idx];
                const isLime = item.tone === 'lime';
                return (
                  <div key={item.step} className={styles.stepCard}>
                    <div className={styles.stepTop}>
                      <span
                        className={`${styles.stepIconCircle} ${
                          isLime ? styles.stepLime : styles.stepEmerald
                        }`}
                      >
                        <IconComp size={18} strokeWidth={2.2} aria-hidden="true" />
                      </span>
                      <div
                        className={`${styles.stepConnector} ${
                          isLime ? styles.connectorLime : styles.connectorEmerald
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className={styles.stepTitle}>{item.title}</h3>
                    <p className={styles.stepDesc}>{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3 — UNIVERSITY PARTNERSHIP ENQUIRY FORM */}
        <section
          id="university-partnership-form"
          className={styles.formSection}
          aria-labelledby="univ-form-heading"
        >
          <div className={styles.formSectionContainer}>
            <header className={styles.formHeader}>
              <h2 id="univ-form-heading" className={styles.lightHeading}>
                Bring Industry-Ready Technology Education to Your Campus
              </h2>
              <p className={styles.lightSubtext}>
                Tell us about your institution. Our team will connect with you to explore a suitable training and academic collaboration model.
              </p>
            </header>

            <UniversityPartnershipForm />
          </div>
        </section>

        {/* SECTION 4 — INDUSTRY ALIGNMENT / RECOGNITION */}
        <section className={styles.recognitionSection} aria-labelledby="recognition-heading">
          <div className={styles.container}>
            <div className={styles.recognitionRow}>
              <div className={styles.recognitionText}>
                <h2 id="recognition-heading" className={styles.recognitionHeading}>
                  Industry-Aligned Learning for Tomorrow&apos;s Workforce
                </h2>
                <p className={styles.recognitionDesc}>
                  Practical learning designed around the technologies and skills employers value.
                </p>
              </div>

              <div className={styles.recognitionBadges}>
                <div className={styles.credentialChip}>
                  <img src={msmeLogo} alt="MSME Registered" className={styles.credImg} loading="lazy" />
                  <div>
                    <div className={styles.credTitle}>Registered under MSME</div>
                    <div className={styles.credSub}>Government of India</div>
                  </div>
                </div>

                <div className={styles.credentialChip}>
                  <img src={isoLogo} alt="ISO 9001:2015 Certified" className={styles.credImg} loading="lazy" />
                  <div>
                    <div className={styles.credTitle}>ISO 9001:2015 Certified</div>
                    <div className={styles.credSub}>Assuring Quality Standards</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5 — WHAT CAN YOUR INSTITUTION ACHIEVE? (5 FEATURE ROWS) */}
        <section className={styles.featuresSection} aria-labelledby="achieve-heading">
          <div className={styles.container}>
            <header className={styles.sectionHeader}>
              <h2 id="achieve-heading" className={styles.darkHeading}>
                What Can Your Institution Achieve with LearnDepth Academy?
              </h2>
              <p className={styles.darkSubtext}>
                Empower your students with practical technology education, industry-oriented projects and career-focused learning experiences. Partner with LearnDepth Academy to bring emerging technologies closer to your campus.
              </p>
            </header>

            <div className={styles.featureRows}>
              {/* Feature 1 */}
              <div className={styles.featureRow}>
                <div className={styles.featureTextCol}>
                  <h3 className={styles.featureTitle}>Build In-Demand Technology Skills</h3>
                  <p className={styles.featureDesc}>
                    Equip students with practical knowledge in Artificial Intelligence, Generative AI, Machine Learning, Python, Data Science, Full Stack Development and other emerging technologies through structured, industry-oriented learning.
                  </p>
                  <a
                    href="#university-partnership-form"
                    onClick={scrollToForm}
                    className={styles.featureBtn}
                  >
                    Explore Training Programs &rarr;
                  </a>
                </div>
                <div className={styles.featureImageCol}>
                  <div className={styles.featureImageFrame}>
                    <img
                      src={featureSkillsImg}
                      alt="Technology course modules for Python, AI, Machine Learning, Data Science and Full Stack Development"
                      className={styles.featureImg}
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>

              {/* Feature 2 */}
              <div className={styles.featureRow}>
                <div className={styles.featureTextCol}>
                  <h3 className={styles.featureTitle}>Track Learning Progress &amp; Practical Assignments</h3>
                  <p className={styles.featureDesc}>
                    Help students move beyond theoretical knowledge through structured learning activities, practical assignments and project-based assessments that encourage continuous improvement.
                  </p>
                  <a
                    href="#university-partnership-form"
                    onClick={scrollToForm}
                    className={styles.featureBtn}
                  >
                    Explore Learning Approach &rarr;
                  </a>
                </div>
                <div className={styles.featureImageCol}>
                  <div className={styles.featureImageFrame}>
                    <img
                      src={featureProgressImg}
                      alt="Illustrative learning progress and assignment completion analytics"
                      className={styles.featureImg}
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>

              {/* Feature 3 */}
              <div className={styles.featureRow}>
                <div className={styles.featureTextCol}>
                  <h3 className={styles.featureTitle}>Prepare Students for Industry Opportunities</h3>
                  <p className={styles.featureDesc}>
                    Help students build practical skills, professional confidence and project experience. Encourage them to develop portfolios and prepare for technology-related career opportunities.
                  </p>
                  <a
                    href="#university-partnership-form"
                    onClick={scrollToForm}
                    className={styles.featureBtn}
                  >
                    Explore Career Opportunities &rarr;
                  </a>
                </div>
                <div className={styles.featureImageCol}>
                  <div className={styles.featureImageFrame}>
                    <img
                      src={featureCareerImg}
                      alt="Student project portfolio and certificate of completion"
                      className={styles.featureImg}
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>

              {/* Feature 4 */}
              <div className={styles.featureRow}>
                <div className={styles.featureTextCol}>
                  <h3 className={styles.featureTitle}>Turn Learning into Real-World Projects</h3>
                  <p className={styles.featureDesc}>
                    Encourage students to apply their knowledge through practical assignments, collaborative development and technology-focused problem-solving experiences.
                  </p>
                  <a
                    href="#university-partnership-form"
                    onClick={scrollToForm}
                    className={styles.featureBtn}
                  >
                    Explore Project-Based Learning &rarr;
                  </a>
                </div>
                <div className={styles.featureImageCol}>
                  <div className={styles.featureImageFrame}>
                    <img
                      src={featureProjectsImg}
                      alt="Engineering students collaborating on real-world software and data projects"
                      className={styles.featureImg}
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>

              {/* Feature 5 */}
              <div className={styles.featureRow}>
                <div className={styles.featureTextCol}>
                  <h3 className={styles.featureTitle}>Empower Faculty &amp; Strengthen Academic Learning</h3>
                  <p className={styles.featureDesc}>
                    Explore opportunities for faculty members and academic departments to engage with emerging technologies, strengthen practical teaching approaches and align student learning with evolving industry requirements.
                  </p>
                  <a
                    href="#university-partnership-form"
                    onClick={scrollToForm}
                    className={styles.featureBtn}
                  >
                    Discuss Faculty Collaboration &rarr;
                  </a>
                </div>
                <div className={styles.featureImageCol}>
                  <div className={styles.featureImageFrame}>
                    <img
                      src={featureFacultyImg}
                      alt="University professor mentoring students in a hands-on AI workshop"
                      className={styles.featureImg}
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6 — UNIVERSITY IMPACT / KEY HIGHLIGHTS */}
        <section className={styles.impactSection} aria-label="University Partnership Highlights">
          <div className={styles.container}>
            <div className={styles.impactGrid}>
              {IMPACT_HIGHLIGHTS.map((item) => {
                const IconComp = item.icon;
                return (
                  <div key={item.title} className={styles.impactItem}>
                    <span className={styles.impactIconWrap}>
                      <IconComp size={22} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <h3 className={styles.impactTitle}>{item.title}</h3>
                    <p className={styles.impactSub}>{item.subtitle}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 7 — WHO CAN PARTNER WITH US? */}
        <section className={styles.audienceSection} aria-labelledby="who-can-partner-heading">
          <div className={styles.container}>
            <header className={styles.sectionHeader}>
              <h2 id="who-can-partner-heading" className={styles.darkHeading}>
                Who Can Partner With LearnDepth Academy?
              </h2>
              <p className={styles.darkSubtext}>
                We welcome educational institutions and academic teams interested in strengthening practical technology education.
              </p>
            </header>

            <div className={styles.audienceGrid}>
              {AUDIENCE_CARDS.map((card) => (
                <article key={card.title} className={styles.audienceCard}>
                  <div>
                    <div className={styles.audienceBadge}>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>INSTITUTIONAL COLLABORATION</span>
                    </div>
                    <h3 className={styles.audienceTitle}>{card.title}</h3>
                    <p className={styles.audienceDesc}>{card.description}</p>
                  </div>
                  <a
                    href="#university-partnership-form"
                    onClick={scrollToForm}
                    className={styles.audienceCta}
                  >
                    {card.cta}
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 8 — TESTIMONIALS / COMMUNITY FEEDBACK */}
        <section className={styles.testimonialsSection} aria-labelledby="community-feedback-heading">
          <div className={styles.container}>
            <header className={styles.sectionHeader}>
              <h2 id="community-feedback-heading" className={styles.lightHeading}>
                What Our Learning Community Says
              </h2>
              <p className={styles.lightSubtext}>
                Authentic feedback shared by learners in the LearnDepth Academy community.
              </p>
            </header>

            {testimonials.length > 0 ? (
              <div className={styles.testimonialsGrid}>
                {testimonials.map((t) => (
                  <article key={t.id} className={styles.testimonialCard}>
                    <p className={styles.testimonialQuote}>&ldquo;{t.content}&rdquo;</p>
                    <div className={styles.testimonialAuthor}>
                      {t.profile_image_url && (
                        <img
                          src={t.profile_image_url}
                          alt={t.name}
                          className={styles.testimonialAvatar}
                          loading="lazy"
                        />
                      )}
                      <div>
                        <div className={styles.testimonialName}>{t.name}</div>
                        {t.bio && <div className={styles.testimonialBio}>{t.bio}</div>}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className={styles.testimonialFallback}>
                <p>
                  Explore verified learner stories and reviews from the LearnDepth Academy community, or connect with our team to discuss an academic pilot for your campus.
                </p>
                <a
                  href="#university-partnership-form"
                  onClick={scrollToForm}
                  className={styles.fallbackBtn}
                >
                  Request University Partnership &rarr;
                </a>
              </div>
            )}
          </div>
        </section>

        {/* SECTION 9 — FAQ */}
        <section className={styles.faqSection} aria-labelledby="univ-faq-heading">
          <div className={styles.faqContainer}>
            <header className={styles.sectionHeader}>
              <h2 id="univ-faq-heading" className={styles.darkHeading}>
                Frequently Asked Questions
              </h2>
            </header>

            <div className={styles.faqList}>
              {UNIVERSITY_FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.q}
                    className={`${styles.faqItem} ${isOpen ? styles.faqItemOpen : ''}`}
                  >
                    <button
                      type="button"
                      className={styles.faqTrigger}
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    >
                      <span className={styles.faqQuestion}>{item.q}</span>
                      <span className={styles.faqIcon} aria-hidden="true">
                        {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                      </span>
                    </button>
                    {isOpen && <p className={styles.faqAnswer}>{item.a}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 10 — REUSED FOOTER */}
      <Footer />
    </div>
  );
}
