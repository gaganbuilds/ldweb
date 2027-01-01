import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import {
  readCourseLandingCatalog,
  readProgramsCatalog,
  readRoadmapCatalog,
} from './staticSeoCatalog.js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://xohibwghvohuvzihvtzf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const DOMAIN = 'https://learndepthacademy.com';

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function generateSitemap() {
  console.log('Generating sitemap...');
  const seenUrls = new Set();
  const entries = [];

  const addUrl = (url, priority = 0.8, changefreq = 'weekly', lastmod = null) => {
    const clean = url.endsWith('/') && url !== `${DOMAIN}/` ? url.slice(0, -1) : url;
    if (seenUrls.has(clean)) return;
    seenUrls.add(clean);
    entries.push({ loc: clean, priority, changefreq, lastmod });
  };

  // 1. Core Public Static Routes
  const staticRoutes = [
    { path: '/', priority: 1.0, freq: 'daily' },
    { path: '/about', priority: 0.8, freq: 'monthly' },
    { path: '/ai-for-students', priority: 0.9, freq: 'weekly' },
    { path: '/data-science', priority: 0.9, freq: 'weekly' },
    { path: '/python-bootcamp', priority: 0.9, freq: 'weekly' },
    { path: '/universities', priority: 0.8, freq: 'monthly' },
    { path: '/hire-from-us', priority: 0.8, freq: 'monthly' },
    { path: '/pricing', priority: 0.7, freq: 'weekly' },
    { path: '/careers', priority: 0.8, freq: 'weekly' },
    { path: '/blog', priority: 0.9, freq: 'daily' },
    { path: '/campus-ambassador', priority: 0.7, freq: 'monthly' },
    { path: '/privacy-policy', priority: 0.4, freq: 'monthly' },
    { path: '/terms-of-service', priority: 0.4, freq: 'monthly' },
  ];
  staticRoutes.forEach((r) => addUrl(`${DOMAIN}${r.path}`, r.priority, r.freq));

  // 2. Static Course Landing Pages
  readCourseLandingCatalog().forEach((c) => {
    if (c.slug) addUrl(`${DOMAIN}/courses/${c.slug}`, 0.9, 'weekly');
  });

  // 3. Static Roadmaps
  readRoadmapCatalog().forEach((r) => {
    if (r.slug) addUrl(`${DOMAIN}/roadmaps/${r.slug}`, 0.8, 'monthly');
  });

  // 4. Programs & Internships
  readProgramsCatalog().forEach((p) => {
    if (p.slug) addUrl(`${DOMAIN}/programs/${p.slug}`, 0.8, 'monthly');
  });

  const internships = [
    'machine-learning',
    'data-science',
    'python',
    'web-development',
    'app-development',
    'ai',
    'java',
    'sales-marketing',
  ];
  internships.forEach((slug) => addUrl(`${DOMAIN}/internships/${slug}`, 0.8, 'monthly'));

  // 5. Dynamic Routes from Supabase (only published & indexable)
  if (supabaseUrl && supabaseKey) {
    const supabase = createClient(supabaseUrl, supabaseKey);

    try {
      const [{ data: courses }, { data: blogs }, { data: jobs }, { data: seoPages }] =
        await Promise.all([
          supabase
            .from('courses')
            .select('slug, updated_at, published_at, seo_index, visibility')
            .eq('publication_status', 'published'),
          supabase
            .from('blogs')
            .select('slug, updated_at, published_at')
            .eq('status', 'published'),
          supabase
            .from('jobs')
            .select('slug, updated_at, published_at')
            .eq('status', 'published')
            .eq('no_index', false),
          supabase
            .from('seo_pages')
            .select('route_path, include_in_sitemap, robots_index, sitemap_priority, updated_at'),
        ]);

      if (courses) {
        courses
          .filter((c) => (c.visibility || 'public') === 'public' && c.seo_index !== false)
          .forEach((c) => {
            addUrl(
              `${DOMAIN}/courses/${c.slug}`,
              0.9,
              'weekly',
              c.updated_at || c.published_at || null
            );
          });
      }

      if (blogs) {
        blogs.forEach((blog) => {
          addUrl(
            `${DOMAIN}/blog/${blog.slug}`,
            0.8,
            'weekly',
            blog.updated_at || blog.published_at || null
          );
        });
      }

      if (jobs) {
        jobs.forEach((job) => {
          addUrl(
            `${DOMAIN}/careers/jobs/${job.slug}`,
            0.8,
            'daily',
            job.updated_at || job.published_at || null
          );
        });
      }

      if (seoPages) {
        seoPages
          .filter((p) => p.include_in_sitemap && p.robots_index !== false)
          .forEach((p) => {
            const normalized = p.route_path.startsWith('/') ? p.route_path : `/${p.route_path}`;
            addUrl(
              `${DOMAIN}${normalized === '/' ? '/' : normalized}`,
              Number(p.sitemap_priority || 0.8),
              'weekly',
              p.updated_at || null
            );
          });
      }
    } catch (err) {
      console.error('Error fetching dynamic routes for sitemap:', err.message);
    }
  } else {
    console.warn('Supabase credentials not found. Dynamic routes skipped.');
  }

  let sitemapContent = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  for (const entry of entries) {
    sitemapContent += `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n`;
    if (entry.lastmod) {
      sitemapContent += `    <lastmod>${new Date(entry.lastmod).toISOString()}</lastmod>\n`;
    }
    sitemapContent += `    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>\n`;
  }
  sitemapContent += `</urlset>\n`;

  const publicDir = path.resolve(process.cwd(), 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapContent);
  console.log(`sitemap.xml generated with ${entries.length} URLs at /public/sitemap.xml`);
}

generateSitemap();
