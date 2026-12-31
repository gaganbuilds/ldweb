import { supabase } from '../admin/services/supabase';
import { courseLandingList } from '../data/courseLandingData';
import { roadmapsList } from '../data/roadmapsData';

const isMissingTable = (err) => {
  const msg = String(err?.message || '').toLowerCase();
  return err?.code === '42P01' || err?.code === 'PGRST205' || msg.includes('does not exist');
};

export const seoService = {
  // =========================================================================
  // SEO PAGES
  // =========================================================================
  async getSeoPages() {
    const { data, error } = await supabase
      .from('seo_pages')
      .select('*')
      .order('route_path', { ascending: true });
    return { data: data || [], error, missingTable: isMissingTable(error) };
  },

  async upsertSeoPage(payload, userId = null) {
    const cleanRoute = payload.route_path?.trim() || '/';
    const row = {
      route_path: cleanRoute.startsWith('/') ? cleanRoute : `/${cleanRoute}`,
      page_name: payload.page_name?.trim() || cleanRoute,
      seo_title: payload.seo_title?.trim() || null,
      meta_description: payload.meta_description?.trim() || null,
      canonical_url: payload.canonical_url?.trim() || null,
      primary_keyword: payload.primary_keyword?.trim() || null,
      secondary_keywords: Array.isArray(payload.secondary_keywords) ? payload.secondary_keywords : [],
      search_intent: payload.search_intent || 'informational',
      robots_index: payload.robots_index !== false,
      robots_follow: payload.robots_follow !== false,
      include_in_sitemap: payload.include_in_sitemap !== false,
      sitemap_priority: Number(payload.sitemap_priority ?? 0.8),
      og_title: payload.og_title?.trim() || null,
      og_description: payload.og_description?.trim() || null,
      og_image_url: payload.og_image_url?.trim() || null,
      og_type: payload.og_type || 'website',
      twitter_card: payload.twitter_card || 'summary_large_image',
      twitter_title: payload.twitter_title?.trim() || null,
      twitter_description: payload.twitter_description?.trim() || null,
      twitter_image_url: payload.twitter_image_url?.trim() || null,
      updated_by: userId || null,
      updated_at: new Date().toISOString(),
    };

    if (payload.id) {
      return supabase.from('seo_pages').update(row).eq('id', payload.id).select('*').single();
    }
    return supabase
      .from('seo_pages')
      .upsert([row], { onConflict: 'route_path' })
      .select('*')
      .single();
  },

  async deleteSeoPage(id) {
    return supabase.from('seo_pages').delete().eq('id', id);
  },

  // =========================================================================
  // KEYWORD MAPPING
  // =========================================================================
  async getKeywords() {
    const { data, error } = await supabase
      .from('seo_keywords')
      .select('*')
      .order('priority', { ascending: true })
      .order('created_at', { ascending: false });
    return { data: data || [], error, missingTable: isMissingTable(error) };
  },

  async upsertKeyword(payload, userId = null) {
    const row = {
      keyword: payload.keyword?.trim(),
      topic_cluster: payload.topic_cluster?.trim() || 'General',
      search_intent: payload.search_intent || 'informational',
      primary_landing_page: payload.primary_landing_page?.trim() || '/',
      supporting_pages: Array.isArray(payload.supporting_pages) ? payload.supporting_pages : [],
      priority: payload.priority || 'medium',
      research_source: payload.research_source?.trim() || 'Internal Topic Audit',
      volume_type: payload.volume_type || 'unmeasured',
      search_volume:
        payload.search_volume !== '' && payload.search_volume != null
          ? Number(payload.search_volume)
          : null,
      competition: payload.competition?.trim() || null,
      status: payload.status || 'mapped',
      notes: payload.notes?.trim() || null,
      researched_at: payload.researched_at || new Date().toISOString().slice(0, 10),
      updated_at: new Date().toISOString(),
      ...(payload.id ? {} : { created_by: userId || null }),
    };

    if (payload.id) {
      return supabase.from('seo_keywords').update(row).eq('id', payload.id).select('*').single();
    }
    return supabase.from('seo_keywords').insert([row]).select('*').single();
  },

  async deleteKeyword(id) {
    return supabase.from('seo_keywords').delete().eq('id', id);
  },

  // =========================================================================
  // GOOGLE SEARCH CONSOLE REPORTS (IMPORTED / CONNECTED)
  // =========================================================================
  async getGscReports(limit = 500) {
    const { data, error } = await supabase
      .from('seo_gsc_reports')
      .select('*')
      .order('impressions', { ascending: false })
      .limit(limit);
    return { data: data || [], error, missingTable: isMissingTable(error) };
  },

  async importGscRows(rows, userId = null) {
    if (!Array.isArray(rows) || rows.length === 0) {
      return { data: [], error: new Error('No rows to import.') };
    }
    const cleanRows = rows.map((r) => ({
      property_url: r.property_url || 'https://learndepthacademy.com/',
      source_type: r.source_type || 'imported',
      report_date: r.report_date || new Date().toISOString().slice(0, 10),
      query: r.query || null,
      page_url: r.page_url || null,
      country: r.country || null,
      device: r.device || null,
      clicks: Number(r.clicks || 0),
      impressions: Number(r.impressions || 0),
      ctr: Number(r.ctr || 0),
      position: Number(r.position || 0),
      imported_by: userId || null,
    }));
    return supabase.from('seo_gsc_reports').insert(cleanRows).select('*');
  },

  async clearGscReports() {
    return supabase.from('seo_gsc_reports').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  },

  // =========================================================================
  // LOCALLY CALCULATED TECHNICAL SEO AUDIT
  // =========================================================================
  async runLocalSeoAudit() {
    const [pagesRes, coursesRes, blogsRes, jobsRes, keywordsRes] = await Promise.all([
      this.getSeoPages(),
      supabase
        .from('courses')
        .select('id, slug, title, short_description, seo_title, seo_description, canonical_url, seo_index, publication_status, visibility, updated_at')
        .eq('publication_status', 'published'),
      supabase
        .from('blogs')
        .select('id, slug, title, excerpt, seo_title, seo_description, canonical_url, status, updated_at')
        .eq('status', 'published'),
      supabase
        .from('jobs')
        .select('id, slug, title, seo_title, seo_description, status, no_index, updated_at')
        .eq('status', 'published'),
      this.getKeywords(),
    ]);

    const seoPages = pagesRes.data || [];
    const courses = (coursesRes.data || []).filter((c) => (c.visibility || 'public') === 'public');
    const blogs = blogsRes.data || [];
    const jobs = jobsRes.data || [];
    const keywords = keywordsRes.data || [];

    const entities = [
      ...seoPages.map((p) => ({
        kind: 'Page',
        name: p.page_name,
        url: p.route_path,
        title: p.seo_title || '',
        description: p.meta_description || '',
        canonical: p.canonical_url || '',
        indexable: p.robots_index !== false,
        inSitemap: p.include_in_sitemap !== false && p.robots_index !== false,
        editLink: '/admin/seo/pages',
      })),
      ...courses.map((c) => ({
        kind: 'Course',
        name: c.title,
        url: `/courses/${c.slug}`,
        title: c.seo_title || c.title || '',
        description: c.seo_description || c.short_description || '',
        canonical: c.canonical_url || '',
        indexable: c.seo_index !== false,
        inSitemap: c.seo_index !== false,
        editLink: `/admin/courses/${c.id}/builder?section=seo`,
      })),
      ...blogs.map((b) => ({
        kind: 'Blog',
        name: b.title,
        url: `/blog/${b.slug}`,
        title: b.seo_title || b.title || '',
        description: b.seo_description || b.excerpt || '',
        canonical: b.canonical_url || '',
        indexable: true,
        inSitemap: true,
        editLink: `/admin/blogs/${b.id}/edit`,
      })),
      ...jobs.map((j) => ({
        kind: 'Job',
        name: j.title,
        url: `/careers/jobs/${j.slug}`,
        title: j.seo_title || j.title || '',
        description: j.seo_description || '',
        canonical: '',
        indexable: !j.no_index,
        inSitemap: !j.no_index,
        editLink: `/admin/jobs/${j.id}/edit`,
      })),
    ];

    const issues = [];
    const titleCounts = new Map();
    const descCounts = new Map();

    entities.forEach((e) => {
      const t = e.title.trim().toLowerCase();
      const d = e.description.trim().toLowerCase();
      if (t) titleCounts.set(t, (titleCounts.get(t) || 0) + 1);
      if (d) descCounts.set(d, (descCounts.get(d) || 0) + 1);
    });

    entities.forEach((e) => {
      if (!e.title.trim()) {
        issues.push({ severity: 'error', kind: e.kind, url: e.url, message: 'Missing SEO title', editLink: e.editLink });
      } else if (titleCounts.get(e.title.trim().toLowerCase()) > 1) {
        issues.push({ severity: 'warning', kind: e.kind, url: e.url, message: 'Duplicate SEO title detected', editLink: e.editLink });
      }

      if (!e.description.trim()) {
        issues.push({ severity: 'error', kind: e.kind, url: e.url, message: 'Missing meta description', editLink: e.editLink });
      } else if (descCounts.get(e.description.trim().toLowerCase()) > 1) {
        issues.push({ severity: 'warning', kind: e.kind, url: e.url, message: 'Duplicate meta description detected', editLink: e.editLink });
      }

      if (e.canonical && e.canonical.includes('www.learndepthacademy.com')) {
        issues.push({ severity: 'warning', kind: e.kind, url: e.url, message: 'Canonical uses www instead of https://learndepthacademy.com', editLink: e.editLink });
      }

      if (!e.indexable && e.url !== '/verify-certificate') {
        issues.push({ severity: 'info', kind: e.kind, url: e.url, message: 'Set to noindex (excluded from search)', editLink: e.editLink });
      }
    });

    const staticCount = courseLandingList.length + roadmapsList.length + 11;
    const sitemapCount = new Set([
      ...entities.filter((e) => e.inSitemap).map((e) => e.url),
      ...courseLandingList.map((c) => `/courses/${c.slug}`),
      ...roadmapsList.map((r) => `/roadmaps/${r.slug}`),
    ]).size;

    return {
      missingTables: pagesRes.missingTable || keywordsRes.missingTable,
      stats: {
        totalAuditedUrls: entities.length,
        sitemapEligibleUrls: Math.max(sitemapCount, staticCount),
        publishedCourses: courses.length,
        publishedBlogs: blogs.length,
        publishedJobs: jobs.length,
        mappedKeywords: keywords.length,
        errorCount: issues.filter((i) => i.severity === 'error').length,
        warningCount: issues.filter((i) => i.severity === 'warning').length,
      },
      issues,
      entities,
    };
  },
};
