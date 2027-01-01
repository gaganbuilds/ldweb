import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import {
  readCourseLandingCatalog,
  readProgramsCatalog,
  readRoadmapCatalog,
} from './staticSeoCatalog.js';

const DOMAIN = 'https://learndepthacademy.com';
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://xohibwghvohuvzihvtzf.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHeadTags(meta) {
  const canonical = meta.canonical || `${DOMAIN}${meta.route === '/' ? '/' : meta.route}`;
  const ogImage = meta.ogImage
    ? meta.ogImage.startsWith('http')
      ? meta.ogImage
      : `${DOMAIN}${meta.ogImage.startsWith('/') ? '' : '/'}${meta.ogImage}`
    : `${DOMAIN}/logo.svg`;
  const robots = meta.robots || 'index, follow';

  const lines = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="${escapeHtml(robots)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta property="og:type" content="${escapeHtml(meta.ogType || 'website')}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.ogTitle || meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.ogDescription || meta.description)}" />`,
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    `<meta property="og:site_name" content="LearnDepth Academy" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:url" content="${escapeHtml(canonical)}" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.twitterTitle || meta.ogTitle || meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.twitterDescription || meta.ogDescription || meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
  ];

  if (meta.schema) {
    lines.push(`<script type="application/ld+json">${JSON.stringify(meta.schema)}</script>`);
  }

  return lines.join('\n    ');
}

function injectRouteHtml(baseHtml, meta) {
  let html = baseHtml.replace(/<title>.*?<\/title>/i, buildHeadTags(meta));
  const fallbackMarkup = `<div id="root"><main style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><h1>${escapeHtml(meta.h1 || meta.title)}</h1><p>${escapeHtml(meta.description)}</p><nav><a href="/">Home</a> <a href="/courses/python-full-stack-development">Courses</a> <a href="/blog">Blog</a> <a href="/about">About</a></nav></main></div>`;
  html = html.replace('<div id="root"></div>', fallbackMarkup);
  return html;
}

async function prerenderSeo() {
  const distDir = path.resolve(process.cwd(), 'dist');
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.warn('dist/index.html not found; skipping prerender-seo.');
    return;
  }

  const baseHtml = fs.readFileSync(indexPath, 'utf8');
  const routesMap = new Map();

  const registerRoute = (meta) => {
    const cleanRoute = meta.route === '/' ? '/' : meta.route.replace(/\/+$/, '');
    routesMap.set(cleanRoute, { ...meta, route: cleanRoute });
  };

  // 1. Core Static Pages
  [
    {
      route: '/',
      title: 'LearnDepth Academy | AI, Python, Data Science & Full Stack Courses',
      h1: 'LearnDepth Academy — Industry-Ready AI, Python & Full Stack Training',
      description: 'LearnDepth Academy helps students and professionals build industry-ready skills through AI, Machine Learning, Python, Data Science, Full Stack courses, internships, and practical projects.',
      schema: {
        '@context': 'https://schema.org',
        '@type': 'EducationalOrganization',
        name: 'LearnDepth Academy LLP',
        url: DOMAIN,
        logo: `${DOMAIN}/logo.svg`,
        telephone: '+919980855683',
        email: 'learndepthacademy@gmail.com',
      },
    },
    {
      route: '/about',
      title: 'About LearnDepth Academy | Technology Education in Mysuru, India',
      h1: 'About LearnDepth Academy',
      description: 'LearnDepth Academy LLP in Mysuru, Karnataka delivers practical AI, Machine Learning, Python, Data Science, and Full Stack training, internships, and career programs.',
    },
    {
      route: '/ai-for-students',
      title: 'AI Courses for Students | LearnDepth Academy',
      h1: 'Artificial Intelligence Courses for Students',
      description: 'Build practical Artificial Intelligence, Python, and Machine Learning skills with real projects and career-ready mentorship.',
    },
    {
      route: '/data-science',
      title: 'Data Science & Analytics Training | LearnDepth Academy',
      h1: 'Data Science and Analytics Courses',
      description: 'Master Python for Data Science, SQL, Machine Learning, and practical analytics projects with LearnDepth Academy.',
    },
    {
      route: '/python-bootcamp',
      title: 'Python Programming Bootcamp | LearnDepth Academy',
      h1: 'Python Programming Bootcamp',
      description: 'Hands-on Python programming bootcamp covering fundamentals, data structures, OOP, and real-world projects.',
    },
    {
      route: '/universities',
      title: 'Campus Upskilling & University Partnerships | LearnDepth Academy',
      h1: 'University Partnerships & Campus Upskilling',
      description: 'Partner with LearnDepth Academy for campus technical upskilling, AI workshops, and industry-aligned student training.',
    },
    {
      route: '/hire-from-us',
      title: 'Hire Industry-Ready Interns & Corporate AI Training | LearnDepth Academy',
      h1: 'Hire Industry-Ready Tech Talent & Corporate Training',
      description: 'Connect with trained technology interns and upskill your engineering teams with LearnDepth Academy.',
    },
    {
      route: '/pricing',
      title: 'Learning Plans & Memberships | LearnDepth Academy',
      h1: 'LearnDepth Academy Learning Plans',
      description: 'Explore LearnDepth Academy learning plans, mentorship access, and career-ready program options.',
    },
    {
      route: '/careers',
      title: 'Careers at LearnDepth Academy | Join Our Team',
      h1: 'Careers at LearnDepth Academy',
      description: 'Explore open roles and teaching opportunities at LearnDepth Academy.',
    },
    {
      route: '/blog',
      title: 'LearnDepth Bytes | AI, Python, Data Science & Career Guides',
      h1: 'LearnDepth Bytes — Technology Tutorials & Career Guides',
      description: 'Practical tutorials, learning roadmaps, and career preparation articles on AI, Python, Machine Learning, Data Science, and Full Stack Development.',
    },
    {
      route: '/campus-ambassador',
      title: 'Campus Ambassador Program | LearnDepth Academy',
      h1: 'LearnDepth Campus Ambassador Program',
      description: 'Represent LearnDepth Academy at your college campus and lead technology learning initiatives.',
    },
    {
      route: '/verify-certificate',
      title: 'Verify LearnDepth Academy Certificate',
      h1: 'Certificate Verification',
      description: 'Verify the authenticity of an official LearnDepth Academy certificate using its unique certificate number.',
      robots: 'noindex, follow',
    },
    {
      route: '/privacy-policy',
      title: 'Privacy Policy | LearnDepth Academy',
      h1: 'Privacy Policy',
      description: 'Learn how LearnDepth Academy collects, uses, stores, and protects personal information across our website and student platform.',
    },
    {
      route: '/terms-of-service',
      title: 'Terms of Service | LearnDepth Academy',
      h1: 'Terms of Service',
      description: 'Read LearnDepth Academy Terms of Service covering account eligibility, course access, intellectual property, project submissions, and certificates.',
    },
  ].forEach(registerRoute);

  // 2. Static Course Landing Pages
  readCourseLandingCatalog().forEach((course) => {
    if (!course.slug) return;
    registerRoute({
      route: `/courses/${course.slug}`,
      title: course.seoTitle || `${course.fullTitle || course.title} | LearnDepth Academy`,
      h1: course.fullTitle || course.title,
      description: course.description,
      schema: {
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: course.fullTitle || course.title,
        description: course.description,
        url: `${DOMAIN}/courses/${course.slug}`,
        provider: {
          '@type': 'Organization',
          name: 'LearnDepth Academy LLP',
          sameAs: DOMAIN,
        },
      },
    });
  });

  // 3. Roadmaps
  readRoadmapCatalog().forEach((r) => {
    if (!r.slug) return;
    registerRoute({
      route: `/roadmaps/${r.slug}`,
      title: r.seoTitle || `${r.title} | LearnDepth Academy`,
      h1: r.title,
      description: r.description,
    });
  });

  // 4. Programs
  readProgramsCatalog().forEach((p) => {
    if (!p.slug) return;
    registerRoute({
      route: `/programs/${p.slug}`,
      title: `${p.title} | LearnDepth Academy`,
      h1: p.title,
      description: p.description || `${p.title} at LearnDepth Academy.`,
    });
  });

  // 5. Dynamic Supabase overrides & published entities
  if (supabaseUrl && supabaseKey) {
    const supabase = createClient(supabaseUrl, supabaseKey);
    try {
      const [{ data: courses }, { data: blogs }, { data: seoPages }] = await Promise.all([
        supabase
          .from('courses')
          .select('slug, title, short_description, thumbnail_url, seo_title, seo_description, canonical_url, seo_index, seo_follow, og_title, og_description, og_image_url, visibility')
          .eq('publication_status', 'published'),
        supabase
          .from('blogs')
          .select('slug, title, excerpt, seo_title, seo_description, canonical_url, og_image, featured_image_url')
          .eq('status', 'published'),
        supabase.from('seo_pages').select('*'),
      ]);

      if (courses) {
        courses
          .filter((c) => (c.visibility || 'public') !== 'private')
          .forEach((c) => {
            registerRoute({
              route: `/courses/${c.slug}`,
              title: c.seo_title || `${c.title} | LearnDepth Academy`,
              h1: c.title,
              description: c.seo_description || c.short_description || `${c.title} course at LearnDepth Academy.`,
              canonical: c.canonical_url || `${DOMAIN}/courses/${c.slug}`,
              robots: `${c.seo_index !== false ? 'index' : 'noindex'}, ${c.seo_follow !== false ? 'follow' : 'nofollow'}`,
              ogTitle: c.og_title || c.seo_title || c.title,
              ogDescription: c.og_description || c.seo_description || c.short_description,
              ogImage: c.og_image_url || c.thumbnail_url || '/logo.svg',
              schema: {
                '@context': 'https://schema.org',
                '@type': 'Course',
                name: c.title,
                description: c.seo_description || c.short_description,
                url: c.canonical_url || `${DOMAIN}/courses/${c.slug}`,
                provider: {
                  '@type': 'Organization',
                  name: 'LearnDepth Academy LLP',
                  sameAs: DOMAIN,
                },
              },
            });
          });
      }

      if (blogs) {
        blogs.forEach((b) => {
          registerRoute({
            route: `/blog/${b.slug}`,
            title: b.seo_title || `${b.title} | LearnDepth Blog`,
            h1: b.title,
            description: b.seo_description || b.excerpt || b.title,
            canonical: b.canonical_url || `${DOMAIN}/blog/${b.slug}`,
            ogType: 'article',
            ogImage: b.og_image || b.featured_image_url || '/logo.svg',
          });
        });
      }

      if (seoPages) {
        seoPages.forEach((p) => {
          const existing = routesMap.get(p.route_path) || { route: p.route_path, h1: p.page_name };
          registerRoute({
            ...existing,
            title: p.seo_title || existing.title,
            description: p.meta_description || existing.description,
            canonical: p.canonical_url || existing.canonical,
            robots: `${p.robots_index !== false ? 'index' : 'noindex'}, ${p.robots_follow !== false ? 'follow' : 'nofollow'}`,
            ogTitle: p.og_title || p.seo_title || existing.ogTitle,
            ogDescription: p.og_description || p.meta_description || existing.ogDescription,
            ogImage: p.og_image_url || existing.ogImage,
          });
        });
      }
    } catch (err) {
      console.warn('prerender-seo Supabase fetch skipped:', err.message);
    }
  }

  let count = 0;
  for (const meta of routesMap.values()) {
    const html = injectRouteHtml(baseHtml, meta);
    if (meta.route === '/') {
      fs.writeFileSync(indexPath, html, 'utf8');
    } else {
      const rel = meta.route.replace(/^\/+/, '');
      const targetDir = path.join(distDir, rel);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
    }
    count += 1;
  }

  // Dedicated 404.html with noindex
  const notFoundHtml = injectRouteHtml(baseHtml, {
    route: '/404',
    title: 'Page Not Found | LearnDepth Academy',
    h1: '404 — Page Not Found',
    description: 'The requested page could not be found on LearnDepth Academy.',
    canonical: `${DOMAIN}/404`,
    robots: 'noindex, nofollow',
  });
  fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');

  console.log(`prerender-seo generated static HTML metadata for ${count} routes + 404.html.`);
}

prerenderSeo();
