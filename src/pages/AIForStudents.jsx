import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../admin/hooks/useAuth';
import { getAppUrl } from '../utils/platformUrls';
import { ArrowRight, Sparkles, TrendingUp } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import FreeLearningPaths, { COURSES as FREE_COURSES } from '../components/FreeLearningPaths';
import WhyLearnDepthAI from '../components/WhyLearnDepthAI';
import AICareerCTASection from '../components/AICareerCTASection';
import { programsData } from '../data/programsData';
import heroStyles from '../components/Hero.module.css';
import aiStudentsHeroImg from '../assets/ai-students-hero.jpg';
import styles from './AIForStudents.module.css';

const AI_TOOLS = ['ChatGPT', 'Google Gemini', 'Microsoft Copilot', 'Amazon Bedrock'];

const AI_COURSES = [
  ...FREE_COURSES.filter((c) =>
    [
      'introduction-to-artificial-intelligence',
      'introduction-to-python-programming',
      'introduction-to-ai-automation'
    ].includes(c.id)
  ).map((c) =>
    c.id === 'introduction-to-python-programming' ? { ...c, category: 'Python' } : c
  ),
  {
    id: programsData['data-science'].id,
    title: programsData['data-science'].title,
    category: 'Data & ML',
    duration: programsData['data-science'].duration,
    description: programsData['data-science'].description,
    badge: 'AI & DATA',
    badgeTone: 'blue',
    href: '/courses/data-science',
    available: true
  },
  {
    id: programsData['machine-learning'].id,
    title: programsData['machine-learning'].title,
    category: 'Data & ML',
    duration: programsData['machine-learning'].duration,
    description: programsData['machine-learning'].description,
    badge: 'AI & ML',
    badgeTone: 'green',
    href: '/courses/machine-learning',
    available: true
  }
];

const AI_CATEGORIES = ['All Free Courses', 'AI', 'Python', 'Data & ML', 'Automation'];

const ADVANTAGE_BLOCKS = [
  {
    id: 'literacy',
    icon: Sparkles,
    heading: 'AI Literacy Is the New Essential Skill',
    description:
      'AI is becoming an essential skill across industries. Learn how to use AI tools effectively, improve productivity and develop the confidence to work in an AI-driven environment.'
  },
  {
    id: 'skills',
    icon: TrendingUp,
    heading: 'Build Skills That Set You Apart',
    description:
      'Go beyond theoretical knowledge. Explore practical AI applications, work on meaningful projects and develop skills that help you stand out in internships, academics and future career opportunities.'
  }
];

export default function AIForStudents() {
  const { session } = useAuth();
  const navigate = useNavigate();

  const handleStartLearningFree = () => {
    const target = getAppUrl(session ? '/dashboard' : '/signin');
    if (target.startsWith('http')) {
      window.location.href = target;
    } else {
      navigate(target);
    }
  };
  return (
    <div className={styles.pageRoot}>
      <SEOHead
        title="AI for Students | LearnDepth Academy"
        description="Develop practical AI skills, build real-world projects, and prepare for an AI-driven future with LearnDepth Academy."
        canonicalUrl="https://www.learndepthacademy.com/ai-for-students"
      />

      {/* Emerald-Green Grid Hero (matching Homepage Hero & Navbar) */}
      <div className={`${heroStyles.emeraldHeroWrapper} ${styles.heroWrapper}`}>
        <div className={heroStyles.gridOverlay} aria-hidden="true" />
        <Navbar variant="home" />

        <section className={styles.heroSection} aria-labelledby="ai-students-heading">
          <div className={styles.heroContainer}>
            {/* Left Column */}
            <div className={styles.heroContent}>
              <p className={styles.eyebrow}>AI FOR STUDENTS &middot; LEARNDEPTH ACADEMY</p>

              <h1 id="ai-students-heading" className={styles.heading}>
                Don&apos;t Let{' '}
                <span className={styles.highlightWrap}>
                  <span className={styles.highlight}>AI</span>
                  <svg
                    className={styles.headingUnderline}
                    viewBox="0 0 120 12"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 9.5C34 3.5 84 2 118 7"
                      stroke="#E8C62B"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{' '}
                Leave You Behind.
              </h1>

              <p className={styles.description}>
                AI is transforming how we learn, work and build our future. Whether you&apos;re a college student or a recent graduate, develop the skills and practical knowledge to stay relevant, become industry-ready and get ahead in the AI-driven world.
              </p>

              <div className={styles.ctaRow}>
                <button
                  type="button"
                  onClick={handleStartLearningFree}
                  className={styles.primaryBtn}
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  <span>Start Learning for Free</span>
                  <ArrowRight size={16} strokeWidth={2.3} aria-hidden="true" />
                </button>

                <Link
                  to="/courses/generative-ai"
                  className={styles.secondaryBtn}
                >
                  Explore AI Opportunities
                </Link>
              </div>

              <div className={styles.toolsBlock}>
                <p className={styles.supportingLine}>
                  UPSKILL IN AI. BUILD REAL-WORLD SKILLS. PREPARE FOR THE FUTURE.
                </p>
                <div className={styles.toolsRow} aria-label="AI tools covered">
                  {AI_TOOLS.map((tool) => (
                    <span key={tool} className={styles.toolTag}>
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Student Learning AI Photograph */}
            <div className={styles.heroVisual}>
              <div className={styles.imageFrame}>
                <img
                  src={aiStudentsHeroImg}
                  alt="Indian college student learning AI and Python on a laptop in a sunlit study space"
                  className={styles.studentImage}
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Section Below Hero: Career Advantage */}
      <main>
        <section className={styles.advantageSection} aria-labelledby="career-advantage-heading">
          <div className={styles.advantageContainer}>
            <h2 id="career-advantage-heading" className={styles.advantageHeading}>
              Turn AI Into Your Biggest Career Advantage
            </h2>

            <div className={styles.blocksGrid}>
              {ADVANTAGE_BLOCKS.map((block) => {
                const IconComp = block.icon;
                return (
                  <article key={block.id} className={styles.advantageBlock}>
                    <div className={styles.iconLineRow}>
                      <span className={styles.iconCircle} aria-hidden="true">
                        <IconComp size={20} strokeWidth={2.2} />
                      </span>
                      <span className={styles.accentLine} aria-hidden="true" />
                    </div>

                    <h3 className={styles.blockHeading}>{block.heading}</h3>
                    <p className={styles.blockDesc}>{block.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <div id="ai-free-courses">
          <FreeLearningPaths courses={AI_COURSES} categories={AI_CATEGORIES} />
        </div>
        <WhyLearnDepthAI />
        <AICareerCTASection />
      </main>

      <Footer />
    </div>
  );
}
