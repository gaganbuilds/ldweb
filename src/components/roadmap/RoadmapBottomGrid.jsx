import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  Briefcase,
  Rocket,
  Check,
  Code2,
  Cpu,
  Database,
  Bot,
  Layers,
  MessageSquare,
  Globe,
  Shield,
  Workflow,
  BarChart3,
  PenTool,
  HeartPulse,
  ArrowRight,
  X,
  Clock
} from 'lucide-react';
import styles from './RoadmapDetail.module.css';

const SKILL_ICON_MAP = {
  message: MessageSquare,
  cpu: Cpu,
  database: Database,
  bot: Bot,
  code: Code2,
  layers: Layers,
  globe: Globe,
  shield: Shield,
  workflow: Workflow,
  chart: BarChart3,
  pen: PenTool,
  heart: HeartPulse
};

export default function RoadmapBottomGrid({ roadmap }) {
  const [activeProject, setActiveProject] = useState(null);

  return (
    <>
      {/* 3-Column Bento: Skills, Real-World Projects, Career Outcomes */}
      <section className={styles.bentoSection} aria-label="Skills, projects, and career outcomes">
        <div className={styles.mainContainer}>
          <div className={styles.threeColBento}>
            {/* Card 1: Skills You'll Gain */}
            <div className={styles.bentoCard}>
              <div className={styles.bentoHeader}>
                <Star size={18} className={styles.greenAccentIcon} fill="#16A34A" aria-hidden="true" />
                <h2 className={styles.bentoTitle}>Skills You&apos;ll Gain</h2>
              </div>

              <div className={styles.skillsGrid}>
                {roadmap.skills.map((skill) => {
                  const IconComp = SKILL_ICON_MAP[skill.iconKey] || Code2;
                  return (
                    <span key={skill.label} className={styles.skillPill}>
                      <IconComp size={14} className={styles.skillIcon} aria-hidden="true" />
                      <span>{skill.label}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Card 2: Real-World Projects */}
            <div className={styles.bentoCard}>
              <div className={styles.bentoHeader}>
                <Briefcase size={18} className={styles.greenAccentIcon} aria-hidden="true" />
                <h2 className={styles.bentoTitle}>Real-World Projects</h2>
              </div>

              <div className={styles.projectsPreviewRow}>
                <div className={styles.projectThumbBox}>
                  <img
                    src={roadmap.heroImage}
                    alt={`${roadmap.breadcrumbLabel} project preview`}
                    className={styles.projectThumbImg}
                    loading="lazy"
                  />
                </div>

                <ul className={styles.projectChecksList}>
                  {roadmap.projects.map((proj) => (
                    <li key={proj.id}>
                      <button
                        type="button"
                        className={styles.projectLinkBtn}
                        onClick={() => setActiveProject(proj)}
                      >
                        <Check size={14} strokeWidth={2.5} className={styles.greenAccentIcon} aria-hidden="true" />
                        <span>{proj.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                className={styles.bentoFooterLink}
                onClick={() => setActiveProject(roadmap.projects[0])}
              >
                View Full Project Specs →
              </button>
            </div>

            {/* Card 3: Career Outcomes */}
            <div className={styles.bentoCard}>
              <div className={styles.bentoHeader}>
                <Rocket size={18} className={styles.greenAccentIcon} aria-hidden="true" />
                <h2 className={styles.bentoTitle}>Career Outcomes</h2>
              </div>

              <ul className={styles.outcomesList}>
                {roadmap.careerOutcomes.map((role) => (
                  <li key={role} className={styles.outcomeItem}>
                    <Check size={15} strokeWidth={2.5} className={styles.greenAccentIcon} aria-hidden="true" />
                    <span>{role}</span>
                  </li>
                ))}
              </ul>

              <Link to={roadmap.ctaCourseHref} className={styles.bentoFooterLink}>
                Explore Learning Program →
              </Link>
            </div>
          </div>

          {/* Industry Use Cases + Next Steps Row */}
          <div className={styles.useCasesRow}>
            <div className={styles.useCasesCard}>
              <div className={styles.bentoHeader}>
                <Briefcase size={18} className={styles.greenAccentIcon} aria-hidden="true" />
                <h2 className={styles.bentoTitle}>Industry Use Cases</h2>
              </div>
              <p className={styles.useCasesSub}>
                Explore how {roadmap.breadcrumbLabel} is applied across real industries
              </p>

              <div className={styles.useCasesGrid}>
                {roadmap.useCases.map((uc) => {
                  const IconComp = SKILL_ICON_MAP[uc.iconKey] || Code2;
                  return (
                    <div key={uc.title} className={styles.useCaseTile}>
                      <span className={styles.useCaseIconWrap} aria-hidden="true">
                        <IconComp size={18} strokeWidth={2.2} />
                      </span>
                      <h3 className={styles.useCaseTitle}>{uc.title}</h3>
                      <p className={styles.useCaseDesc}>{uc.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={styles.nextStepsCard}>
              <div className={styles.bentoHeader}>
                <Star size={18} className={styles.greenAccentIcon} fill="#16A34A" aria-hidden="true" />
                <h2 className={styles.bentoTitle}>{roadmap.nextSteps.title}</h2>
              </div>
              <p className={styles.nextStepsDesc}>{roadmap.nextSteps.description}</p>
              <Link to={roadmap.nextSteps.ctaHref} className={styles.nextStepsLink}>
                {roadmap.nextSteps.ctaLabel}
              </Link>
            </div>
          </div>

          {/* Bottom Emerald Banner */}
          <div className={styles.journeyBanner}>
            <div className={styles.journeyBannerLeft}>
              <span className={styles.journeyIconBox} aria-hidden="true">
                <BarChart3 size={22} />
              </span>
              <div>
                <h2 className={styles.journeyTitle}>
                  Start Your Journey in {roadmap.breadcrumbLabel}
                </h2>
                <p className={styles.journeyDesc}>
                  Build practical skills, work on real-world projects, and prepare for high-growth tech roles.
                </p>
              </div>
            </div>

            <Link
              to={roadmap.ctaCourseHref}
              className={styles.journeyArrowBtn}
              aria-label={`Start ${roadmap.breadcrumbLabel} course`}
            >
              <ArrowRight size={20} strokeWidth={2.4} />
            </Link>
          </div>
        </div>
      </section>

      {/* Detailed Industry Project Brief Modal */}
      {activeProject && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveProject(null);
          }}
        >
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.modalEyebrow}>
                  {activeProject.stageRef} &middot; {activeProject.difficulty}
                </span>
                <h3 id="project-modal-title" className={styles.modalTitle}>
                  {activeProject.title}
                </h3>
              </div>
              <button
                type="button"
                className={styles.topicCloseBtn}
                onClick={() => setActiveProject(null)}
                aria-label="Close project brief"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.modalProjectTabs}>
                {roadmap.projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`${styles.modalTabBtn} ${p.id === activeProject.id ? styles.modalTabActive : ''}`}
                    onClick={() => setActiveProject(p)}
                  >
                    {p.title}
                  </button>
                ))}
              </div>

              <p className={styles.studyText}>{activeProject.problemStatement || activeProject.shortDesc}</p>

              {(activeProject.architecture || activeProject.dataRequirements) && (
                <div className={styles.metaCalloutRow}>
                  {activeProject.architecture && (
                    <div className={styles.metaCalloutBox}>
                      <span className={styles.metaCalloutLabel}>System Architecture</span>
                      <p className={styles.metaCalloutText}>{activeProject.architecture}</p>
                    </div>
                  )}
                  {activeProject.dataRequirements && (
                    <div className={styles.metaCalloutBox}>
                      <span className={styles.metaCalloutLabel}>Database &amp; Data Requirements</span>
                      <p className={styles.metaCalloutText}>{activeProject.dataRequirements}</p>
                    </div>
                  )}
                </div>
              )}

              <div className={styles.modalMetaRow}>
                <span>
                  <Clock size={14} className={styles.greenAccentIcon} aria-hidden="true" />
                  Duration: <strong>{activeProject.duration}</strong>
                </span>
                <span>
                  Deliverable: <strong>{activeProject.deliverable}</strong>
                </span>
              </div>

              <div className={styles.modalTechRow}>
                {activeProject.technologies.map((tech) => (
                  <span key={tech} className={styles.skillPill}>
                    {tech}
                  </span>
                ))}
              </div>

              <div className={styles.modalTwoCol}>
                <div>
                  <h4 className={styles.modalSubHeading}>Functional Requirements</h4>
                  <ul className={styles.studyStepsList}>
                    {activeProject.requirements.map((r) => (
                      <li key={r} className={styles.studyStepItem}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className={styles.modalSubHeading}>Implementation Milestones</h4>
                  <ol className={styles.studyStepsList}>
                    {activeProject.steps.map((s) => (
                      <li key={s} className={styles.studyStepItem}>{s}</li>
                    ))}
                  </ol>
                </div>
              </div>

              {(activeProject.testing || activeProject.deployment) && (
                <div className={styles.metaCalloutRow}>
                  {activeProject.testing && (
                    <div className={styles.metaCalloutBox}>
                      <span className={styles.metaCalloutLabel}>Testing Requirements</span>
                      <p className={styles.metaCalloutText}>{activeProject.testing}</p>
                    </div>
                  )}
                  {activeProject.deployment && (
                    <div className={styles.metaCalloutBox}>
                      <span className={styles.metaCalloutLabel}>Deployment Requirements</span>
                      <p className={styles.metaCalloutText}>{activeProject.deployment}</p>
                    </div>
                  )}
                </div>
              )}

              <div className={styles.expectedBox}>
                <strong>Expected Output &amp; Deliverable:</strong> {activeProject.expectedOutput}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
