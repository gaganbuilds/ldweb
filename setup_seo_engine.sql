-- ============================================================================
-- LEARNDEPTH ACADEMY — ADVANCED SEO ENGINE & ORGANIC GROWTH MIGRATION
-- Creates centralized SEO page management, keyword mapping, and Search Console
-- imported/connected analytics tables inside the existing Supabase project.
-- ============================================================================

-- 1. Centralized Public Page SEO Configuration
CREATE TABLE IF NOT EXISTS public.seo_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_path TEXT NOT NULL UNIQUE,
  page_name TEXT NOT NULL,
  seo_title TEXT,
  meta_description TEXT,
  canonical_url TEXT,
  primary_keyword TEXT,
  secondary_keywords TEXT[] NOT NULL DEFAULT '{}',
  search_intent TEXT NOT NULL DEFAULT 'informational'
    CHECK (search_intent IN ('informational', 'commercial', 'transactional', 'navigational', 'local')),
  robots_index BOOLEAN NOT NULL DEFAULT true,
  robots_follow BOOLEAN NOT NULL DEFAULT true,
  include_in_sitemap BOOLEAN NOT NULL DEFAULT true,
  sitemap_priority NUMERIC(2,1) NOT NULL DEFAULT 0.8,
  og_title TEXT,
  og_description TEXT,
  og_image_url TEXT,
  og_type TEXT NOT NULL DEFAULT 'website',
  twitter_card TEXT NOT NULL DEFAULT 'summary_large_image',
  twitter_title TEXT,
  twitter_description TEXT,
  twitter_image_url TEXT,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.seo_pages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read seo_pages" ON public.seo_pages;
CREATE POLICY "Public read seo_pages"
  ON public.seo_pages FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins manage seo_pages" ON public.seo_pages;
CREATE POLICY "Admins manage seo_pages"
  ON public.seo_pages FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 2. Keyword Research & Topic Cluster Mapping
CREATE TABLE IF NOT EXISTS public.seo_keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword TEXT NOT NULL,
  topic_cluster TEXT NOT NULL,
  search_intent TEXT NOT NULL DEFAULT 'informational'
    CHECK (search_intent IN ('informational', 'commercial', 'transactional', 'navigational', 'local')),
  primary_landing_page TEXT NOT NULL,
  supporting_pages TEXT[] NOT NULL DEFAULT '{}',
  priority TEXT NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('high', 'medium', 'low')),
  research_source TEXT NOT NULL DEFAULT 'Internal Topic Audit',
  volume_type TEXT NOT NULL DEFAULT 'unmeasured'
    CHECK (volume_type IN ('measured_gsc', 'external_tool', 'unmeasured')),
  search_volume INTEGER,
  competition TEXT,
  status TEXT NOT NULL DEFAULT 'mapped'
    CHECK (status IN ('mapped', 'in_progress', 'published', 'needs_update')),
  notes TEXT,
  researched_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.seo_keywords ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage seo_keywords" ON public.seo_keywords;
CREATE POLICY "Admins manage seo_keywords"
  ON public.seo_keywords FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 3. Google Search Console Imported / Connected Metrics
CREATE TABLE IF NOT EXISTS public.seo_gsc_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_url TEXT NOT NULL DEFAULT 'https://learndepthacademy.com/',
  source_type TEXT NOT NULL DEFAULT 'imported'
    CHECK (source_type IN ('imported', 'api')),
  report_date DATE NOT NULL DEFAULT CURRENT_DATE,
  query TEXT,
  page_url TEXT,
  country TEXT,
  device TEXT,
  clicks INTEGER NOT NULL DEFAULT 0,
  impressions INTEGER NOT NULL DEFAULT 0,
  ctr NUMERIC(6,4) NOT NULL DEFAULT 0,
  position NUMERIC(6,2) NOT NULL DEFAULT 0,
  imported_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_seo_gsc_reports_date ON public.seo_gsc_reports (report_date DESC);
CREATE INDEX IF NOT EXISTS idx_seo_gsc_reports_page ON public.seo_gsc_reports (page_url);

ALTER TABLE public.seo_gsc_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage seo_gsc_reports" ON public.seo_gsc_reports;
CREATE POLICY "Admins manage seo_gsc_reports"
  ON public.seo_gsc_reports FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 4. Seed Core Public Pages (Idempotent)
INSERT INTO public.seo_pages (
  route_path, page_name, seo_title, meta_description, canonical_url,
  primary_keyword, search_intent, robots_index, robots_follow, include_in_sitemap, sitemap_priority
)
VALUES
  ('/', 'Homepage', 'LearnDepth Academy | AI, Python, Data Science & Full Stack Courses', 'LearnDepth Academy helps students and professionals build industry-ready skills through AI, Machine Learning, Python, Data Science, Full Stack courses, internships, and practical projects.', 'https://learndepthacademy.com/', 'technology courses and internships', 'commercial', true, true, true, 1.0),
  ('/about', 'About Us', 'About LearnDepth Academy | Technology Education in Mysuru, India', 'LearnDepth Academy LLP in Mysuru, Karnataka delivers practical AI, Machine Learning, Python, Data Science, and Full Stack training, internships, and career programs.', 'https://learndepthacademy.com/about', 'LearnDepth Academy Mysuru', 'local', true, true, true, 0.8),
  ('/ai-for-students', 'AI for Students', 'AI Courses for Students | LearnDepth Academy', 'Build practical Artificial Intelligence, Python, and Machine Learning skills with real projects and career-ready mentorship for college students and graduates.', 'https://learndepthacademy.com/ai-for-students', 'AI courses for students', 'commercial', true, true, true, 0.9),
  ('/data-science', 'Data Science', 'Data Science & Analytics Training | LearnDepth Academy', 'Master Python for Data Science, SQL, Machine Learning, and practical analytics projects with LearnDepth Academy.', 'https://learndepthacademy.com/data-science', 'Data Science course', 'commercial', true, true, true, 0.9),
  ('/python-bootcamp', 'Python Bootcamp', 'Python Programming Bootcamp | LearnDepth Academy', 'Hands-on Python programming bootcamp covering fundamentals, data structures, OOP, and real-world projects.', 'https://learndepthacademy.com/python-bootcamp', 'Python programming course', 'transactional', true, true, true, 0.9),
  ('/universities', 'For Universities', 'Campus Upskilling & University Partnerships | LearnDepth Academy', 'Partner with LearnDepth Academy for campus technical upskilling, AI workshops, and industry-aligned student training.', 'https://learndepthacademy.com/universities', 'campus upskilling programs', 'commercial', true, true, true, 0.8),
  ('/hire-from-us', 'For Companies / Hire With Us', 'Hire Industry-Ready Interns & Corporate AI Training | LearnDepth Academy', 'Connect with trained technology interns and upskill your engineering teams with LearnDepth Academy.', 'https://learndepthacademy.com/hire-from-us', 'hire trained tech interns', 'commercial', true, true, true, 0.8),
  ('/pricing', 'Membership & Plans', 'Learning Plans & Memberships | LearnDepth Academy', 'Explore LearnDepth Academy learning plans, mentorship access, and career-ready program options.', 'https://learndepthacademy.com/pricing', 'LearnDepth Academy plans', 'transactional', true, true, true, 0.7),
  ('/careers', 'Careers', 'Careers at LearnDepth Academy | Join Our Team', 'Explore open roles and teaching opportunities at LearnDepth Academy.', 'https://learndepthacademy.com/careers', 'LearnDepth Academy careers', 'navigational', true, true, true, 0.8),
  ('/blog', 'LearnDepth Bytes (Blog)', 'LearnDepth Bytes | AI, Python, Data Science & Career Guides', 'Practical tutorials, learning roadmaps, and career preparation articles on Artificial Intelligence, Python, Machine Learning, Data Science, and Full Stack Development.', 'https://learndepthacademy.com/blog', 'programming and AI tutorials', 'informational', true, true, true, 0.9),
  ('/campus-ambassador', 'Campus Ambassador', 'Campus Ambassador Program | LearnDepth Academy', 'Represent LearnDepth Academy at your college campus and lead technology learning initiatives.', 'https://learndepthacademy.com/campus-ambassador', 'campus ambassador program', 'informational', true, true, true, 0.7),
  ('/verify-certificate', 'Certificate Verification', 'Verify LearnDepth Academy Certificate', 'Verify the authenticity of an official LearnDepth Academy certificate using its unique certificate number.', 'https://learndepthacademy.com/verify-certificate', 'verify LearnDepth certificate', 'navigational', true, true, false, 0.4)
ON CONFLICT (route_path) DO NOTHING;

-- 5. Seed Initial Topic Cluster Keyword Map (without fabricated volumes)
INSERT INTO public.seo_keywords (
  keyword, topic_cluster, search_intent, primary_landing_page, supporting_pages, priority, research_source, volume_type, status
)
SELECT * FROM (VALUES
  ('Artificial Intelligence courses', 'Artificial Intelligence', 'commercial', '/ai-for-students', ARRAY['/programs/generative-ai', '/roadmaps/ai-engineer'], 'high', 'Seed Topic Audit', 'unmeasured', 'mapped'),
  ('Generative AI training', 'Artificial Intelligence', 'commercial', '/programs/generative-ai', ARRAY['/roadmaps/generative-ai', '/ai-for-students'], 'high', 'Seed Topic Audit', 'unmeasured', 'mapped'),
  ('Machine Learning course', 'Machine Learning', 'commercial', '/programs/machine-learning', ARRAY['/internships/machine-learning'], 'high', 'Seed Topic Audit', 'unmeasured', 'mapped'),
  ('Python programming course', 'Python', 'commercial', '/python-bootcamp', ARRAY['/programs/python', '/courses/python-full-stack-development'], 'high', 'Seed Topic Audit', 'unmeasured', 'mapped'),
  ('Data Science courses', 'Data Science', 'commercial', '/data-science', ARRAY['/programs/data-science', '/internships/data-science'], 'high', 'Seed Topic Audit', 'unmeasured', 'mapped'),
  ('Full Stack Development course', 'Full Stack and Development', 'commercial', '/courses/python-full-stack-development', ARRAY['/programs/full-stack-development', '/roadmaps/python-full-stack'], 'high', 'Seed Topic Audit', 'unmeasured', 'mapped'),
  ('IT internships for students', 'Career and Professional Learning', 'transactional', '/internships/ai', ARRAY['/internships/python', '/internships/web-development'], 'high', 'Seed Topic Audit', 'unmeasured', 'mapped'),
  ('IT training institute in Mysuru', 'Local SEO', 'local', '/about', ARRAY['/'], 'high', 'Local Business Audit', 'unmeasured', 'mapped')
) AS seed(keyword, topic_cluster, search_intent, primary_landing_page, supporting_pages, priority, research_source, volume_type, status)
WHERE NOT EXISTS (SELECT 1 FROM public.seo_keywords LIMIT 1);
