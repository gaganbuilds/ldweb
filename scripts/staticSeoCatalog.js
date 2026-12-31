import fs from 'fs';
import path from 'path';

export function readRoadmapCatalog() {
  const dir = path.resolve(process.cwd(), 'src/data/roadmaps');
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js'));
  const items = [];
  for (const file of files) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    const slugMatch = text.match(/slug:\s*['"]([^'"]+)['"]/);
    const titleMatch = text.match(/title:\s*['"]([^'"]+)['"]/);
    const seoTitleMatch = text.match(/seoTitle:\s*['"]([^'"]+)['"]/);
    const descMatch = text.match(/description:\s*['"]([^'"]+)['"]/);
    if (slugMatch) {
      items.push({
        slug: slugMatch[1],
        title: titleMatch?.[1] || slugMatch[1],
        seoTitle: seoTitleMatch?.[1] || null,
        description: descMatch?.[1] || '',
      });
    }
  }
  return items;
}

export function readCourseLandingCatalog() {
  const filePath = path.resolve(process.cwd(), 'src/data/courseLandingData.js');
  if (!fs.existsSync(filePath)) return [];
  const text = fs.readFileSync(filePath, 'utf8');
  const slugMatches = [...text.matchAll(/slug:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  const uniqueSlugs = Array.from(new Set(slugMatches));
  return uniqueSlugs.map((slug) => {
    const blockStart = text.indexOf(`slug: '${slug}'`) !== -1
      ? text.indexOf(`slug: '${slug}'`)
      : text.indexOf(`slug: "${slug}"`);
    const slice = blockStart >= 0 ? text.slice(blockStart, blockStart + 1800) : '';
    const seoTitle = slice.match(/seoTitle:\s*['"]([^'"]+)['"]/)?.[1] || null;
    const fullTitle = slice.match(/fullTitle:\s*['"]([^'"]+)['"]/)?.[1] || slug;
    const description = slice.match(/description:\s*['"]([^'"]+)['"]/)?.[1] || '';
    return { slug, seoTitle, fullTitle, description };
  });
}

export function readProgramsCatalog() {
  const filePath = path.resolve(process.cwd(), 'src/data/programsData.js');
  if (!fs.existsSync(filePath)) return [];
  const text = fs.readFileSync(filePath, 'utf8');
  const slugMatches = [...text.matchAll(/slug:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  const uniqueSlugs = Array.from(new Set(slugMatches));
  return uniqueSlugs.map((slug) => {
    const blockStart = text.indexOf(`slug: '${slug}'`) !== -1
      ? text.indexOf(`slug: '${slug}'`)
      : text.indexOf(`slug: "${slug}"`);
    const slice = blockStart >= 0 ? text.slice(blockStart, blockStart + 1200) : '';
    const title = slice.match(/title:\s*['"]([^'"]+)['"]/)?.[1] || slug;
    const description =
      slice.match(/description:\s*['"]([^'"]+)['"]/)?.[1] ||
      slice.match(/shortDescription:\s*['"]([^'"]+)['"]/)?.[1] ||
      '';
    return { slug, title, description };
  });
}
