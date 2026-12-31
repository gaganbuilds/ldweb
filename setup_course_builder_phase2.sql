-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 2 MIGRATION
-- Advanced Curriculum & Module Builder
-- Safely extends existing `course_modules` and `course_lessons` tables.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Extend public.course_modules
ALTER TABLE public.course_modules
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS detailed_description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS estimated_duration TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published',
  ADD COLUMN IF NOT EXISTS is_required BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS unlock_after_previous BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'course_modules_status_check'
  ) THEN
    ALTER TABLE public.course_modules
      ADD CONSTRAINT course_modules_status_check
      CHECK (status IN ('draft', 'published'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_course_modules_course_slug
  ON public.course_modules (course_id, slug)
  WHERE slug IS NOT NULL;

CREATE OR REPLACE FUNCTION public.handle_course_modules_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_course_modules_updated ON public.course_modules;
CREATE TRIGGER on_course_modules_updated
  BEFORE UPDATE ON public.course_modules
  FOR EACH ROW EXECUTE FUNCTION public.handle_course_modules_updated_at();

-- 2. Extend public.course_lessons
ALTER TABLE public.course_lessons
  ADD COLUMN IF NOT EXISTS short_description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS estimated_duration TEXT,
  ADD COLUMN IF NOT EXISTS is_required BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_course_lessons_slug ON public.course_lessons (slug);

CREATE OR REPLACE FUNCTION public.handle_course_lessons_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_course_lessons_updated ON public.course_lessons;
CREATE TRIGGER on_course_lessons_updated
  BEFORE UPDATE ON public.course_lessons
  FOR EACH ROW EXECUTE FUNCTION public.handle_course_lessons_updated_at();

-- 3. Tighten RLS so draft modules & their lessons are hidden from non-admins
DROP POLICY IF EXISTS "Read modules of published courses" ON public.course_modules;
CREATE POLICY "Read modules of published courses"
  ON public.course_modules
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin_user()
    OR (
      status = 'published'
      AND EXISTS (
        SELECT 1 FROM public.courses c
        WHERE c.id = course_modules.course_id
          AND c.publication_status = 'published'
      )
    )
  );

DROP POLICY IF EXISTS "Read published lessons of published courses" ON public.course_lessons;
CREATE POLICY "Read published lessons of published courses"
  ON public.course_lessons
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin_user()
    OR (
      publication_status = 'published'
      AND EXISTS (
        SELECT 1
        FROM public.course_modules m
        JOIN public.courses c ON c.id = m.course_id
        WHERE m.id = course_lessons.module_id
          AND m.status = 'published'
          AND c.publication_status = 'published'
      )
    )
  );

-- 4. Atomic Transaction RPCs for Drag-and-Drop Reordering
CREATE OR REPLACE FUNCTION public.reorder_course_modules(
  p_course_id UUID,
  p_ordered_module_ids UUID[]
)
RETURNS void AS $$
DECLARE
  v_idx INTEGER := 1;
  v_mod_id UUID;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only administrators can reorder modules.';
  END IF;

  FOREACH v_mod_id IN ARRAY p_ordered_module_ids LOOP
    UPDATE public.course_modules
    SET display_order = v_idx,
        updated_at = now()
    WHERE id = v_mod_id
      AND course_id = p_course_id;
    v_idx := v_idx + 1;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.reorder_module_lessons(
  p_module_id UUID,
  p_ordered_lesson_ids UUID[]
)
RETURNS void AS $$
DECLARE
  v_idx INTEGER := 1;
  v_lesson_id UUID;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only administrators can reorder lessons.';
  END IF;

  FOREACH v_lesson_id IN ARRAY p_ordered_lesson_ids LOOP
    UPDATE public.course_lessons
    SET module_id = p_module_id,
        display_order = v_idx,
        updated_at = now()
    WHERE id = v_lesson_id;
    v_idx := v_idx + 1;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
