import { useState, useEffect } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import SEOHead from '../components/SEOHead';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import RoadmapHero from '../components/roadmap/RoadmapHero';
import RoadmapMindmapSection from '../components/roadmap/RoadmapMindmapSection';
import TopicLearningPanel from '../components/roadmap/TopicLearningPanel';
import RoadmapBottomGrid from '../components/roadmap/RoadmapBottomGrid';
import RelatedRoadmapsSection from '../components/roadmap/RelatedRoadmapsSection';
import { getRoadmapBySlug } from '../data/roadmapsData';
import styles from '../components/roadmap/RoadmapDetail.module.css';

export default function RoadmapDetailPage() {
  const { slug } = useParams();
  const roadmap = getRoadmapBySlug(slug);

  const [selectedStageIndex, setSelectedStageIndex] = useState(0);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [completedTopicIds, setCompletedTopicIds] = useState([]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (roadmap?.stages) {
      const currentIdx = roadmap.stages.findIndex((s) => s.status === 'current');
      setSelectedStageIndex(currentIdx >= 0 ? currentIdx : 0);
      setSelectedTopic(null);
    }
    try {
      const saved = localStorage.getItem(`ld_roadmap_progress_${slug}`);
      setCompletedTopicIds(saved ? JSON.parse(saved) : []);
    } catch {
      setCompletedTopicIds([]);
    }
  }, [slug]);

  const toggleTopicComplete = (topicId) => {
    setCompletedTopicIds((prev) => {
      const next = prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [...prev, topicId];
      try {
        localStorage.setItem(`ld_roadmap_progress_${slug}`, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  if (!roadmap) {
    return <Navigate to="/404" replace />;
  }

  const activeStage = roadmap.stages[selectedStageIndex] || roadmap.stages[0];

  return (
    <div className={styles.pageRoot}>
      <SEOHead
        title={roadmap.seoTitle}
        description={roadmap.description}
        canonicalUrl={`https://www.learndepthacademy.com/roadmaps/${roadmap.slug}`}
      />

      <div className={styles.navbarBar}>
        <Navbar variant="home" />
      </div>

      <main>
        <RoadmapHero roadmap={roadmap} />

        <RoadmapMindmapSection
          roadmap={roadmap}
          selectedStageIndex={selectedStageIndex}
          onSelectStage={setSelectedStageIndex}
          selectedTopic={selectedTopic}
          onSelectTopic={setSelectedTopic}
          completedTopicIds={completedTopicIds}
          onToggleTopicComplete={toggleTopicComplete}
        />

        <TopicLearningPanel
          topic={selectedTopic}
          stage={activeStage}
          isCompleted={selectedTopic ? completedTopicIds.includes(selectedTopic.id) : false}
          onToggleComplete={toggleTopicComplete}
          onClose={() => setSelectedTopic(null)}
        />

        <RoadmapBottomGrid roadmap={roadmap} />

        <RelatedRoadmapsSection currentSlug={roadmap.slug} />
      </main>

      <Footer />
    </div>
  );
}
