import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Code2,
  ExternalLink,
  HelpCircle,
  ListChecks,
  Terminal,
  X
} from 'lucide-react';
import styles from './RoadmapDetail.module.css';

export default function TopicLearningPanel({
  topic,
  stage,
  isCompleted = false,
  onToggleComplete,
  onClose
}) {
  const [selectedOption, setSelectedOption] = useState(null);

  useEffect(() => {
    setSelectedOption(null);
  }, [topic?.id]);

  if (!topic || !topic.detail) return null;

  const { detail } = topic;
  const quiz = detail.knowledgeCheck;
  const isCorrect = selectedOption !== null && quiz && selectedOption === quiz.correctIndex;

  return (
    <section className={styles.topicPanelSection} aria-labelledby="topic-study-heading">
      <div className={styles.mainContainer}>
        <div className={styles.topicStudyCard}>
          <div className={styles.topicStudyHeader}>
            <div>
              <span className={styles.topicStudyEyebrow}>
                STAGE {stage?.number}: {stage?.title?.toUpperCase()} &middot; {topic.estimatedTime}
              </span>
              <h2 id="topic-study-heading" className={styles.topicStudyTitle}>
                {topic.title}
              </h2>
            </div>

            <div className={styles.topicHeaderActions}>
              {onToggleComplete && (
                <button
                  type="button"
                  className={`${styles.completeToggleBtn} ${isCompleted ? styles.completeToggleBtnDone : ''}`}
                  onClick={() => onToggleComplete(topic.id)}
                >
                  <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                  <span>{isCompleted ? 'Completed' : 'Mark Completed'}</span>
                </button>
              )}

              <button
                type="button"
                className={styles.topicCloseBtn}
                onClick={onClose}
                aria-label="Close topic study panel"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className={styles.topicStudyGrid}>
            {/* Left Main Learning Content */}
            <div className={styles.topicStudyMain}>
              {(detail.whatItIs || detail.whyItExists) && (
                <div className={styles.metaCalloutRow}>
                  {detail.whatItIs && (
                    <div className={styles.metaCalloutBox}>
                      <span className={styles.metaCalloutLabel}>What It Is</span>
                      <p className={styles.metaCalloutText}>{detail.whatItIs}</p>
                    </div>
                  )}
                  {detail.whyItExists && (
                    <div className={styles.metaCalloutBox}>
                      <span className={styles.metaCalloutLabel}>Why It Exists &amp; Problem Solved</span>
                      <p className={styles.metaCalloutText}>{detail.whyItExists}</p>
                    </div>
                  )}
                </div>
              )}

              <div className={styles.studyBlock}>
                <h3 className={styles.studyBlockHeading}>
                  <BookOpen size={16} className={styles.greenAccentIcon} aria-hidden="true" />
                  <span>Technical Explanation &amp; Architecture</span>
                </h3>
                <p className={styles.studyText}>{detail.explanation}</p>
                {detail.internalMechanics && (
                  <p className={styles.studyText}>{detail.internalMechanics}</p>
                )}
              </div>

              {detail.industryApplication && (
                <div className={styles.studyBlock}>
                  <h3 className={styles.studyBlockHeading}>
                    <Briefcase size={16} className={styles.greenAccentIcon} aria-hidden="true" />
                    <span>Real-World Industry Application</span>
                  </h3>
                  <p className={styles.studyText}>{detail.industryApplication}</p>
                </div>
              )}

              {detail.steps?.length > 0 && (
                <div className={styles.studyBlock}>
                  <h3 className={styles.studyBlockHeading}>
                    <ListChecks size={16} className={styles.greenAccentIcon} aria-hidden="true" />
                    <span>Practical Implementation Steps</span>
                  </h3>
                  <ol className={styles.studyStepsList}>
                    {detail.steps.map((step, i) => (
                      <li key={i} className={styles.studyStepItem}>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {detail.codeExample && (
                <div className={styles.studyBlock}>
                  <h3 className={styles.studyBlockHeading}>
                    <Code2 size={16} className={styles.greenAccentIcon} aria-hidden="true" />
                    <span>Code / Configuration Example</span>
                  </h3>
                  <pre className={styles.codeBlock}>
                    <code>{detail.codeExample}</code>
                  </pre>
                  {detail.expectedResult && (
                    <p className={styles.studyText}>
                      <strong>Expected Result:</strong> {detail.expectedResult}
                    </p>
                  )}
                </div>
              )}

              {detail.commonErrors && (
                <div className={styles.errorNoteBox}>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={14} aria-hidden="true" /> Common Pitfalls &amp; Debugging:
                  </strong>{' '}
                  {detail.commonErrors}
                </div>
              )}
            </div>

            {/* Right Practical Exercises, Prerequisites, Assignment & Knowledge Check */}
            <div className={styles.topicStudySide}>
              {(detail.prerequisites || detail.nextTopic) && (
                <div className={styles.practiceBox}>
                  {detail.prerequisites && (
                    <p className={styles.practiceText} style={{ marginBottom: detail.nextTopic ? 8 : 0 }}>
                      <strong>Prerequisites:</strong> {detail.prerequisites}
                    </p>
                  )}
                  {detail.nextTopic && (
                    <p className={styles.practiceText}>
                      <strong>Learn Next:</strong> {detail.nextTopic}
                    </p>
                  )}
                </div>
              )}

              {detail.tools?.length > 0 && (
                <div className={styles.practiceBox}>
                  <h4 className={styles.practiceTitle}>Tools &amp; Technologies</h4>
                  <div className={styles.skillsGrid}>
                    {detail.tools.map((t) => (
                      <span key={t} className={styles.skillPill}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {detail.exercise && (
                <div className={styles.practiceBox}>
                  <h4 className={styles.practiceTitle}>
                    <Terminal size={15} className={styles.greenAccentIcon} aria-hidden="true" />
                    <span>Practical Exercise</span>
                  </h4>
                  <p className={styles.practiceText}>{detail.exercise}</p>
                </div>
              )}

              {detail.assignment && (
                <div className={styles.practiceBox}>
                  <h4 className={styles.practiceTitle}>
                    <CheckCircle2 size={15} className={styles.greenAccentIcon} aria-hidden="true" />
                    <span>Mini Assignment</span>
                  </h4>
                  <p className={styles.practiceText}>{detail.assignment}</p>
                </div>
              )}

              {quiz && (
                <div className={styles.quizBox}>
                  <h4 className={styles.practiceTitle}>
                    <HelpCircle size={15} className={styles.greenAccentIcon} aria-hidden="true" />
                    <span>Knowledge Check</span>
                  </h4>
                  <p className={styles.quizQuestion}>{quiz.question}</p>

                  <div className={styles.quizOptions}>
                    {quiz.options.map((opt, idx) => {
                      const isPicked = selectedOption === idx;
                      const isRight = idx === quiz.correctIndex;
                      let stateClass = '';
                      if (selectedOption !== null) {
                        if (isRight) stateClass = styles.quizOptionCorrect;
                        else if (isPicked) stateClass = styles.quizOptionWrong;
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`${styles.quizOptionBtn} ${stateClass}`}
                          onClick={() => setSelectedOption(idx)}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption !== null && (
                    <p className={isCorrect ? styles.quizFeedbackOk : styles.quizFeedbackNote}>
                      {isCorrect ? 'Correct! ' : 'Not quite — '}
                      {quiz.explanation}
                    </p>
                  )}
                </div>
              )}

              {detail.resources?.length > 0 && (
                <div className={styles.resourcesMiniBox}>
                  <h4 className={styles.practiceTitle}>Official Documentation &amp; Resources</h4>
                  <ul className={styles.miniResourcesList}>
                    {detail.resources.map((res) => (
                      <li key={res.label}>
                        {res.url.startsWith('http') ? (
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.miniResourceLink}
                          >
                            <span>{res.label}</span>
                            <ExternalLink size={12} />
                          </a>
                        ) : (
                          <Link to={res.url} className={styles.miniResourceLink}>
                            <span>{res.label}</span>
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
