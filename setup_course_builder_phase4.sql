-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 4 MIGRATION
-- Advanced Learning Resource & Content Library
-- Reuses `public.lesson_resources` and private `lesson-resources` bucket.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Organizational Folders (logical hierarchy only)
CREATE TABLE IF NOT EXISTS public.resource_folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  parent_id UUID REFERENCES public.resource_folders(id) ON DELETE RESTRICT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_resource_folders_parent ON public.resource_folders (parent_id);

ALTER TABLE public.resource_folders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage resource folders" ON public.resource_folders;
CREATE POLICY "Admins manage resource folders"
  ON public.resource_folders
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 2. Centralized Resource Assets (single canonical storage reference per uploaded file)
CREATE TABLE IF NOT EXISTS public.resource_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  description TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'document' CHECK (
    category IN (
      'video', 'document', 'pdf', 'presentation',
      'image', 'audio', 'code', 'archive', 'other'
    )
  ),
  file_type TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT '',
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  storage_path TEXT NOT NULL UNIQUE,
  folder_id UUID REFERENCES public.resource_folders(id) ON DELETE SET NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  visibility TEXT NOT NULL DEFAULT 'course_restricted' CHECK (
    visibility IN ('private', 'course_restricted', 'public')
  ),
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_resource_assets_category ON public.resource_assets (category);
CREATE INDEX IF NOT EXISTS idx_resource_assets_folder ON public.resource_assets (folder_id);
CREATE INDEX IF NOT EXISTS idx_resource_assets_visibility ON public.resource_assets (visibility);
CREATE INDEX IF NOT EXISTS idx_resource_assets_archived ON public.resource_assets (archived_at);

CREATE OR REPLACE FUNCTION public.handle_resource_assets_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_resource_assets_updated ON public.resource_assets;
CREATE TRIGGER on_resource_assets_updated
  BEFORE UPDATE ON public.resource_assets
  FOR EACH ROW EXECUTE FUNCTION public.handle_resource_assets_updated_at();

ALTER TABLE public.resource_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage resource assets" ON public.resource_assets;
CREATE POLICY "Admins manage resource assets"
  ON public.resource_assets
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 3. Extend existing `lesson_resources` to reference `resource_assets`
ALTER TABLE public.lesson_resources
  ADD COLUMN IF NOT EXISTS asset_id UUID REFERENCES public.resource_assets(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_lesson_resources_asset ON public.lesson_resources (asset_id);

-- 4. Backfill existing `lesson_resources` with `storage_path` into `resource_assets` (idempotent)
INSERT INTO public.resource_assets (
  title,
  original_filename,
  description,
  category,
  file_type,
  mime_type,
  file_size_bytes,
  storage_path,
  visibility,
  created_at
)
SELECT DISTINCT ON (lr.storage_path)
  lr.title,
  COALESCE(NULLIF(split_part(lr.storage_path, '/', array_length(string_to_array(lr.storage_path, '/'), 1)), ''), lr.title),
  COALESCE(lr.description, ''),
  CASE lr.resource_type
    WHEN 'pdf' THEN 'pdf'
    WHEN 'presentation' THEN 'presentation'
    WHEN 'zip' THEN 'archive'
    WHEN 'code' THEN 'code'
    ELSE 'document'
  END,
  COALESCE(NULLIF(split_part(lr.storage_path, '.', array_length(string_to_array(lr.storage_path, '.'), 1)), ''), lr.resource_type),
  '',
  COALESCE(lr.file_size_bytes, 0),
  lr.storage_path,
  'course_restricted',
  lr.created_at
FROM public.lesson_resources lr
WHERE lr.storage_path IS NOT NULL AND lr.storage_path <> ''
ON CONFLICT (storage_path) DO NOTHING;

UPDATE public.lesson_resources lr
SET asset_id = ra.id
FROM public.resource_assets ra
WHERE lr.storage_path = ra.storage_path
  AND lr.asset_id IS NULL;

-- 5. Update storage read policy to also honor explicit `visibility = 'public'` on `resource_assets`
-- while keeping `private` and `course_restricted` strictly enforced
DROP POLICY IF EXISTS "Authenticated users read lesson resource files" ON storage.objects;
CREATE POLICY "Authenticated users read lesson resource files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'lesson-resources'
    AND (
      public.is_admin_user()
      OR EXISTS (
        SELECT 1
        FROM public.resource_assets ra
        WHERE ra.storage_path = storage.objects.name
          AND ra.visibility = 'public'
          AND ra.archived_at IS NULL
      )
      OR EXISTS (
        SELECT 1
        FROM public.lesson_resources lr
        JOIN public.course_lessons l ON l.id = lr.lesson_id
        JOIN public.course_modules m ON m.id = l.module_id
        WHERE lr.storage_path = storage.objects.name
          AND lr.is_published = true
          AND (l.is_free_preview = true OR public.can_access_course(m.course_id))
      )
    )
  );
