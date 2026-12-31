import { useState, useEffect, useMemo } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Play,
  BookOpen,
  MessageSquare,
  GitBranch,
  ChevronDown,
  ChevronUp,
  Search
} from 'lucide-react';
import styles from './RoadmapDetail.module.css';

export default function RoadmapMindmapSection({
  roadmap,
  selectedStageIndex,
  onSelectStage,
  selectedTopic,
  onSelectTopic,
  completedTopicIds = [],
  onToggleTopicComplete
}) {
  const stages = roadmap.stages || [];
  const activeStage = stages[selectedStageIndex] || stages[0];
  const [expandedTopicIds, setExpandedTopicIds] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (activeStage?.topics?.[0]) {
      setExpandedTopicIds({ [activeStage.topics[0].id]: true });
    }
  }, [activeStage?.id]);

  const allTopics = useMemo(
    () =>
      stages.flatMap((stage, stageIdx) =>
        (stage.topics || []).map((topic) => ({
          stageIdx,
          stageTitle: stage.title,
          topic
        }))
      ),
    [stages]
  );

  const totalTopicsCount = allTopics.length;
  const completedCount = allTopics.filter(
    (entry) => completedTopicIds.includes(entry.topic.id) || entry.topic.status === 'completed'
  ).length;
  const progressPct = totalTopicsCount > 0 ? Math.round((completedCount / totalTopicsCount) * 100) : 0;

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allTopics
      .filter(({ topic, stageTitle }) => {
        const subMatch = (topic.subtopics || []).some((sub) => {
          const text = typeof sub === 'string' ? sub : `${sub.title} ${sub.summary || ''}`;
          return text.toLowerCase().includes(q);
        });
        return (
          topic.title.toLowerCase().includes(q) ||
          stageTitle.toLowerCase().includes(q) ||
          subMatch
        );
      })
      .slice(0, 8);
  }, [searchQuery, allTopics]);

  if (!activeStage) return null;

  const topics = activeStage.topics || [];

  const handleTopicClick = (topic) => {
    onSelectTopic(topic);
    setExpandedTopicIds((prev) => ({
      ...prev,
      [topic.id]: !prev[topic.id]
    }));
  };

  const getEffectiveTopicStatus = (topic) => {
    if (completedTopicIds.includes(topic.id)) return 'completed';
    return topic.status;
  };

  const renderStatusBadge = (status) => {
    if (status === 'completed') {
      return (
        <span className={`${styles.nodeStatusIcon} ${styles.statusDone}`} title="Completed">
          <Check size={12} strokeWidth={2.8} />
        </span>
      );
    }
    if (status === 'current') {
      return (
        <span className={`${styles.nodeStatusIcon} ${styles.statusPlay}`} title="In Progress">
          <Play size={11} fill="currentColor" />
        </span>
      );
    }
    return (
      <span className={`${styles.nodeStatusIcon} ${styles.statusLock}`} title="Upcoming">
        <Lock size={11} />
      </span>
    );
  };

  const infoTarget = selectedTopic || activeStage;

  return (
    <section className={styles.mindmapSection} aria-labelledby="your-roadmap-heading">
      <div className={styles.mainContainer}>
        <div className={styles.mindmapCard}>
          <header className={styles.mindmapHeader}>
            <div className={styles.mindmapTitleRow}>
              <GitBranch size={20} strokeWidth={2.2} className={styles.greenAccentIcon} aria-hidden="true" />
              <h2 id="your-roadmap-heading" className={styles.sectionTitle}>
                Your Learning Roadmap
              </h2>
            </div>
            <p className={styles.sectionSubtitle}>
              Click any stage or topic node to inspect technical explanations, prerequisites, code examples, exercises, and knowledge checks.
            </p>

            <div className={styles.mindmapTopControls}>
              <div className={styles.searchInputWrap}>
                <Search size={15} className={styles.searchIcon} aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search topics, tools, or subtopics..."
                  className={styles.searchInput}
                  aria-label="Search roadmap topics"
                />
              </div>

              <div className={styles.progressSummary}>
                <span className={styles.progressText}>
                  {completedCount} / {totalTopicsCount} Topics ({progressPct}%)
                </span>
                <div className={styles.progressTrack} aria-hidden="true">
                  <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            </div>
          </header>

          {searchMatches.length > 0 && (
            <div className={styles.searchResultsBar} role="region" aria-label="Matching topics">
              {searchMatches.map(({ stageIdx, stageTitle, topic }) => (
                <button
                  key={topic.id}
                  type="button"
                  className={styles.searchResultChip}
                  onClick={() => {
                    onSelectStage(stageIdx);
                    onSelectTopic(topic);
                    setExpandedTopicIds((prev) => ({ ...prev, [topic.id]: true }));
                    setSearchQuery('');
                  }}
                >
                  {stageTitle} → {topic.title}
                </button>
              ))}
            </div>
          )}

          <div className={styles.mindmapThreeCol}>
            {/* LEFT COLUMN: Vertical Learning Stages */}
            <div className={styles.stagesColumn} role="tablist" aria-label="Learning stages">
              {stages.map((stage, idx) => {
                const isSelected = idx === selectedStageIndex;
                const stageTopics = stage.topics || [];
                const allStageTopicsDone =
                  stageTopics.length > 0 &&
                  stageTopics.every((t) => getEffectiveTopicStatus(t) === 'completed');
                const isCompleted = stage.status === 'completed' || allStageTopicsDone;

                return (
                  <button
                    key={stage.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`${styles.stageItem} ${isSelected ? styles.stageItemActive : ''}`}
                    onClick={() => {
                      onSelectStage(idx);
                      onSelectTopic(null);
                    }}
                  >
                    <div className={styles.stageIndicatorCol}>
                      <span
                        className={`${styles.stageCircle} ${
                          isSelected
                            ? styles.stageCircleActive
                            : isCompleted
                            ? styles.stageCircleDone
                            : styles.stageCircleUpcoming
                        }`}
                      >
                        {isCompleted && !isSelected ? (
                          <Check size={13} strokeWidth={2.8} />
                        ) : (
                          stage.number
                        )}
                      </span>
                      {idx < stages.length - 1 && <span className={styles.stageConnector} aria-hidden="true" />}
                    </div>

                    <div className={styles.stageTextCol}>
                      <div className={styles.stageLabelRow}>
                        <span className={styles.stageName}>
                          {stage.number}. {stage.title}
                        </span>
                        {isSelected && <ChevronRight size={15} className={styles.stageArrow} aria-hidden="true" />}
                      </div>
                      <p className={styles.stageShortDesc}>{stage.shortDesc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* CENTER COLUMN: Interactive Mindmap */}
            <div className={styles.mindmapCenter}>
              <div className={styles.stageNavBar}>
                <button
                  type="button"
                  className={styles.stageNavBtn}
                  onClick={() => {
                    onSelectStage(Math.max(0, selectedStageIndex - 1));
                    onSelectTopic(null);
                  }}
                  disabled={selectedStageIndex === 0}
                  aria-label="Previous stage"
                >
                  <ChevronLeft size={16} />
                </button>

                <span className={styles.stageNavPill}>
                  Step {activeStage.number} : {activeStage.title}
                </span>

                <button
                  type="button"
                  className={styles.stageNavBtn}
                  onClick={() => {
                    onSelectStage(Math.min(stages.length - 1, selectedStageIndex + 1));
                    onSelectTopic(null);
                  }}
                  disabled={selectedStageIndex >= stages.length - 1}
                  aria-label="Next stage"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className={styles.mindmapCanvas}>
                {/* Central Stage Node */}
                <button
                  type="button"
                  className={`${styles.centralNode} ${!selectedTopic ? styles.centralNodeActive : ''}`}
                  onClick={() => onSelectTopic(null)}
                >
                  <span className={styles.centralNodeIcon} aria-hidden="true">
                    <MessageSquare size={18} strokeWidth={2.2} />
                  </span>
                  <span className={styles.centralNodeTitle}>{activeStage.title}</span>
                </button>

                {/* Curved SVG Connector Lines (Desktop) */}
                <svg
                  className={styles.connectorSvg}
                  viewBox="0 0 80 260"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M0 130 C35 130, 40 30, 80 30" stroke="#16A34A" strokeWidth="1.6" strokeOpacity="0.45" />
                  <path d="M0 130 C35 130, 40 96, 80 96" stroke="#16A34A" strokeWidth="1.6" strokeOpacity="0.45" />
                  <path d="M0 130 C35 130, 40 164, 80 164" stroke="#16A34A" strokeWidth="1.6" strokeOpacity="0.45" />
                  <path d="M0 130 C35 130, 40 230, 80 230" stroke="#16A34A" strokeWidth="1.6" strokeOpacity="0.45" />
                </svg>

                {/* Topic Nodes + Expandable Subtopics */}
                <div className={styles.topicsColumn}>
                  {topics.map((topic) => {
                    const isTopicSelected = selectedTopic?.id === topic.id;
                    const isExpanded = !!expandedTopicIds[topic.id];
                    const effectiveStatus = getEffectiveTopicStatus(topic);

                    return (
                      <div key={topic.id} className={styles.topicNodeGroup}>
                        <button
                          type="button"
                          className={`${styles.topicNodeBtn} ${isTopicSelected ? styles.topicNodeSelected : ''}`}
                          onClick={() => handleTopicClick(topic)}
                          aria-expanded={isExpanded}
                        >
                          <BookOpen size={14} className={styles.topicBookIcon} aria-hidden="true" />
                          <span className={styles.topicNodeTitle}>
                            {topic.title}
                            {topic.optional && <span className={styles.optionalBadge}>Optional</span>}
                          </span>
                          {renderStatusBadge(effectiveStatus)}
                          {topic.subtopics?.length > 0 && (
                            isExpanded ? (
                              <ChevronUp size={14} className={styles.expandChevron} aria-hidden="true" />
                            ) : (
                              <ChevronDown size={14} className={styles.expandChevron} aria-hidden="true" />
                            )
                          )}
                        </button>

                        {isExpanded && topic.subtopics?.length > 0 && (
                          <ul className={styles.subtopicsList}>
                            {topic.subtopics.map((sub, sIdx) => {
                              const subTitle = typeof sub === 'string' ? sub : sub.title;
                              const subSummary = typeof sub === 'object' ? sub.summary : null;
                              return (
                                <li key={subTitle || sIdx} className={subSummary ? styles.subtopicDetailCard : undefined}>
                                  <div className={styles.subtopicItem}>
                                    <span className={styles.subtopicDot} aria-hidden="true" />
                                    <span>{subTitle}</span>
                                  </div>
                                  {subSummary && <p className={styles.subtopicSummary}>{subSummary}</p>}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Dark-Emerald Dynamic Info Sidebar */}
            <aside className={styles.stageSidebar} aria-label="Selected stage or topic details">
              <div className={styles.sidebarTopTag}>
                {selectedTopic ? 'SELECTED TOPIC' : 'ABOUT THIS STAGE'}
              </div>

              <h3 className={styles.sidebarHeading}>{infoTarget.title}</h3>

              <p className={styles.sidebarDesc}>
                {selectedTopic
                  ? selectedTopic.detail?.whatItIs || selectedTopic.detail?.explanation
                  : activeStage.overview}
              </p>

              <div className={styles.sidebarMetaBox}>
                <Clock size={16} className={styles.sidebarLimeIcon} aria-hidden="true" />
                <div>
                  <span className={styles.sidebarMetaLabel}>Estimated Time</span>
                  <strong className={styles.sidebarMetaValue}>
                    {selectedTopic ? selectedTopic.estimatedTime : activeStage.estimatedTime}
                  </strong>
                </div>
              </div>

              {!selectedTopic && activeStage.whyItMatters && (
                <div className={styles.sidebarWhyBox}>
                  <span className={styles.sidebarSubLabel}>Why It Matters</span>
                  <p className={styles.sidebarSmallText}>{activeStage.whyItMatters}</p>
                </div>
              )}

              <div className={styles.sidebarTakeaways}>
                <span className={styles.sidebarSubLabel}>
                  {selectedTopic ? 'Implementation Steps' : 'Key Takeaways'}
                </span>
                <ul className={styles.takeawayList}>
                  {(selectedTopic
                    ? selectedTopic.detail?.steps || []
                    : activeStage.keyTakeaways || []
                  ).map((item) => (
                    <li key={item} className={styles.takeawayItem}>
                      <Check size={14} strokeWidth={2.5} className={styles.sidebarLimeIcon} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {(selectedTopic?.detail?.tools || activeStage.tools)?.length > 0 && (
                <div className={styles.sidebarTools}>
                  <span className={styles.sidebarSubLabel}>Tools &amp; Tech</span>
                  <div className={styles.sidebarToolPills}>
                    {(selectedTopic?.detail?.tools || activeStage.tools).map((tool) => (
                      <span key={tool} className={styles.sidebarToolPill}>
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(selectedTopic?.detail?.prerequisites || activeStage.prerequisites) && (
                <p className={styles.sidebarPrereq}>
                  <strong>Prerequisites:</strong>{' '}
                  {selectedTopic?.detail?.prerequisites || activeStage.prerequisites}
                </p>
              )}

              {selectedTopic && onToggleTopicComplete ? (
                <button
                  type="button"
                  className={styles.sidebarStudyBtn}
                  onClick={() => onToggleTopicComplete(selectedTopic.id)}
                >
                  {completedTopicIds.includes(selectedTopic.id)
                    ? '✓ Completed (Click to Undo)'
                    : 'Mark Topic as Completed'}
                </button>
              ) : (
                !selectedTopic &&
                topics[0] && (
                  <button
                    type="button"
                    className={styles.sidebarStudyBtn}
                    onClick={() => onSelectTopic(topics[0])}
                  >
                    Open Topic Study Guide →
                  </button>
                )
              )}
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
