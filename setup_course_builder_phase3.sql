-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 3 MIGRATION
-- Advanced Lesson Content Studio
-- Safely extends existing `public.course_lessons` and `lesson-resources` RLS.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Extend public.course_lessons with video chapters, transcript, subtitles & content metadata
ALTER TABLE public.course_lessons
  ADD COLUMN IF NOT EXISTS video_title TEXT,
  ADD COLUMN IF NOT EXISTS video_chapters JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS transcript_text TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS subtitle_path TEXT,
  ADD COLUMN IF NOT EXISTS content_meta JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 2. Allow enrolled students / free-preview readers to read lesson-specific images & subtitles
-- stored under `images/<lesson_id>/...` or `subtitles/<lesson_id>/...` in `lesson-resources`
DROP POLICY IF EXISTS "Authenticated users read lesson studio assets" ON storage.objects;
CREATE POLICY "Authenticated users read lesson studio assets"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'lesson-resources'
    AND (
      public.is_admin_user()
      OR EXISTS (
        SELECT 1
        FROM public.course_lessons l
        JOIN public.course_modules m ON m.id = l.module_id
        WHERE (
          storage.objects.name LIKE ('images/' || l.id::text || '/%')
          OR storage.objects.name LIKE ('subtitles/' || l.id::text || '/%')
        )
        AND l.publication_status = 'published'
        AND (l.is_free_preview = true OR public.can_access_course(m.course_id))
      )
    )
  );
