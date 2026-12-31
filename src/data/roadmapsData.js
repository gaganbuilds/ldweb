import { generativeAiRoadmap } from './roadmaps/generativeAiRoadmap';
import { pythonFullStackRoadmap } from './roadmaps/pythonFullStackRoadmap';
import { javaFullStackRoadmap } from './roadmaps/javaFullStackRoadmap';
import { dataAnalystRoadmap } from './roadmaps/dataAnalystRoadmap';
import { aiEngineerRoadmap } from './roadmaps/aiEngineerRoadmap';

export const roadmapsData = {
  'generative-ai': generativeAiRoadmap,
  'python-full-stack': pythonFullStackRoadmap,
  'java-full-stack': javaFullStackRoadmap,
  'data-analyst': dataAnalystRoadmap,
  'ai-engineer': aiEngineerRoadmap
};

export function getRoadmapBySlug(slug) {
  return roadmapsData[slug] || null;
}

export function getRelatedRoadmaps(currentSlug, limit = 3) {
  const current = roadmapsData[currentSlug];
  if (!current) return [];

  const selected = [];
  const used = new Set([currentSlug]);

  if (Array.isArray(current.relatedSlugs)) {
    for (const slug of current.relatedSlugs) {
      if (!used.has(slug) && roadmapsData[slug]) {
        selected.push(roadmapsData[slug]);
        used.add(slug);
      }
      if (selected.length >= limit) return selected;
    }
  }

  for (const item of Object.values(roadmapsData)) {
    if (selected.length >= limit) break;
    if (!used.has(item.slug)) {
      selected.push(item);
      used.add(item.slug);
    }
  }

  return selected;
}
