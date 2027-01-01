-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 9: SEO MANAGEMENT MIGRATION
-- Adds SEO, Open Graph, Twitter/X, canonical, and robots directive columns
-- directly to public.courses safely and idempotently.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS seo_title TEXT,
  ADD COLUMN IF NOT EXISTS seo_description TEXT,
  ADD COLUMN IF NOT EXISTS canonical_url TEXT,
  ADD COLUMN IF NOT EXISTS seo_index BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS seo_follow BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS og_title TEXT,
  ADD COLUMN IF NOT EXISTS og_description TEXT,
  ADD COLUMN IF NOT EXISTS og_image_url TEXT,
  ADD COLUMN IF NOT EXISTS twitter_title TEXT,
  ADD COLUMN IF NOT EXISTS twitter_description TEXT,
  ADD COLUMN IF NOT EXISTS twitter_image_url TEXT;

COMMENT ON COLUMN public.courses.seo_title IS 'Custom SEO page title (falls back to course title when null/empty)';
COMMENT ON COLUMN public.courses.seo_description IS 'Custom meta description for search engines';
COMMENT ON COLUMN public.courses.canonical_url IS 'Optional custom canonical URL for the public course page';
COMMENT ON COLUMN public.courses.seo_index IS 'Whether search engines may index this published course (true = index, false = noindex)';
COMMENT ON COLUMN public.courses.seo_follow IS 'Whether search engines may follow links on this course page (true = follow, false = nofollow)';

NOTIFY pgrst, 'reload schema';
