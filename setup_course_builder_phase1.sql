-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 1 MIGRATION
-- Extends existing Phase 2 `public.courses` table and `course-thumbnails`
-- storage policies safely and idempotently.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Extend public.courses with missing Phase 1 authoring & lifecycle columns
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS banner_url TEXT,
  ADD COLUMN IF NOT EXISTS intro_video_url TEXT,
  ADD COLUMN IF NOT EXISTS highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS target_audience JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS visibility TEXT NOT NULL DEFAULT 'public',
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- 2. Ensure visibility constraint is safe and idempotent
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'courses_visibility_check'
  ) THEN
    ALTER TABLE public.courses
      ADD CONSTRAINT courses_visibility_check
      CHECK (visibility IN ('public', 'unlisted', 'private'));
  END IF;
END $$;

-- 3. Expand publication_status constraint to support 'unpublished' alongside existing states
ALTER TABLE public.courses DROP CONSTRAINT IF EXISTS courses_publication_status_check;
ALTER TABLE public.courses
  ADD CONSTRAINT courses_publication_status_check
  CHECK (publication_status IN ('draft', 'published', 'unpublished', 'archived'));

-- 4. Backfill published_at for already published courses where null
UPDATE public.courses
SET published_at = COALESCE(published_at, updated_at, created_at)
WHERE publication_status = 'published' AND published_at IS NULL;

-- 5. Helpful index for visibility & lifecycle queries
CREATE INDEX IF NOT EXISTS idx_courses_visibility ON public.courses (visibility);
CREATE INDEX IF NOT EXISTS idx_courses_updated_at ON public.courses (updated_at DESC);

-- 6. Ensure existing `course-thumbnails` bucket exists and admins can upload thumbnails & banners
INSERT INTO storage.buckets (id, name, public)
VALUES ('course-thumbnails', 'course-thumbnails', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read course thumbnails" ON storage.objects;
CREATE POLICY "Public read course thumbnails"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'course-thumbnails');

DROP POLICY IF EXISTS "Admins manage course thumbnails" ON storage.objects;
CREATE POLICY "Admins manage course thumbnails"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (bucket_id = 'course-thumbnails' AND public.is_admin_user())
  WITH CHECK (bucket_id = 'course-thumbnails' AND public.is_admin_user());
