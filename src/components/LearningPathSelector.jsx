import studentPathImg from '../assets/path-student.jpg';
import businessTeamImg from '../assets/about_hero.jpg';
import universityPathImg from '../assets/path-university.jpg';
import styles from './LearningPathSelector.module.css';

const PATH_CARDS = [
  {
    id: 'student',
    heading: "I'm a student",
    description:
      'Build skills that prepare you for the future. Learn programming, AI, data science and other in-demand technologies through practical courses, hands-on projects and guided learning. Start as a beginner and work towards becoming industry-ready.',
    ctaLabel: 'Explore Learning Programs →',
    href: '/programs',
    image: studentPathImg,
    imageAlt: 'Student working on a laptop',
    curveVariant: 'one'
  },
  {
    id: 'business-owner',
    heading: "I'm a business owner",
    description:
      'Want your team to work smarter with technology and AI? We help businesses build practical AI capabilities through corporate training, customized learning programs and hands-on implementation-focused guidance aligned with real business goals.',
    ctaLabel: 'Explore Corporate Training →',
    href: '/hire-from-us',
    image: businessTeamImg,
    imageAlt: 'Business team collaborating in corporate technology training',
    curveVariant: 'two'
  },
  {
    id: 'university',
    heading: 'For Universities',
    description:
      'Bring practical AI, data science and software engineering upskilling directly to your campus. Partner with LearnDepth Academy to equip students with industry-aligned training, real-world projects and career readiness.',
    ctaLabel: 'Partner With Us →',
    href: '/universities',
    image: universityPathImg,
    imageAlt: 'University students and faculty collaborating on campus AI upskilling',
    curveVariant: 'three'
  }
];

export default function LearningPathSelector() {
  return (
    <section className={styles.section} aria-labelledby="learning-path-heading">
      <div className={styles.container}>
        <h2 id="learning-path-heading" className={styles.sectionHeading}>
          Find the Right Learning Path for You
        </h2>

        <div className={styles.cardsGrid}>
          {PATH_CARDS.map((card) => (
            <article key={card.id} className={styles.card}>
              <div className={styles.cardTop}>
                <div className={styles.mediaBox}>
                  <img
                    src={card.image}
                    alt={card.imageAlt}
                    className={styles.cardImage}
                    loading="lazy"
                  />
                  <div className={styles.navyTint} aria-hidden="true" />
                  {card.curveVariant === 'one' && (
                    <svg
                      className={styles.curveSvg}
                      viewBox="0 0 400 250"
                      fill="none"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M-20 140 C 80 70, 180 210, 290 120 C 340 80, 385 110, 420 145"
                        stroke="#38BDF8"
                        strokeWidth="1.6"
                        strokeOpacity="0.8"
                      />
                    </svg>
                  )}
                  {card.curveVariant === 'two' && (
                    <svg
                      className={styles.curveSvg}
                      viewBox="0 0 400 250"
                      fill="none"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M-15 65 C 95 160, 220 20, 420 130"
                        stroke="#38BDF8"
                        strokeWidth="1.6"
                        strokeOpacity="0.8"
                      />
                    </svg>
                  )}
                  {card.curveVariant === 'three' && (
                    <svg
                      className={styles.curveSvg}
                      viewBox="0 0 400 250"
                      fill="none"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M-20 185 C 90 110, 195 45, 305 145 C 350 185, 390 125, 420 95"
                        stroke="#38BDF8"
                        strokeWidth="1.6"
                        strokeOpacity="0.8"
                      />
                    </svg>
                  )}
                </div>

                <h3 className={styles.cardHeading}>{card.heading}</h3>
                <p className={styles.cardDescription}>{card.description}</p>
              </div>

              <a href={card.href} className={styles.ctaButton}>
                {card.ctaLabel}
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
