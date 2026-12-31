-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 9
-- Course Preview, Quality Control, Review Workflow & Publication History
-- Idempotent migration extending Phase 1-8 tables and RPCs.
-- ============================================================================

-- 1. Extend public.courses with lightweight versioning & review metadata
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS version_number INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS review_status TEXT NOT NULL DEFAULT 'none'
    CHECK (review_status IN ('none', 'pending_review', 'changes_requested', 'approved')),
  ADD COLUMN IF NOT EXISTS review_notes TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_quality_check JSONB,
  ADD COLUMN IF NOT EXISTS last_quality_checked_at TIMESTAMPTZ;

-- 2. Lightweight Publication Audit History Table
CREATE TABLE IF NOT EXISTS public.course_publication_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  action TEXT NOT NULL CHECK (
    action IN (
      'published',
      'unpublished',
      'archived',
      'restored',
      'submitted_for_review',
      'changes_requested',
      'approved',
      'revalidated'
    )
  ),
  previous_status TEXT,
  new_status TEXT,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_pub_history_course
  ON public.course_publication_history(course_id, created_at DESC);

ALTER TABLE public.course_publication_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read publication history" ON public.course_publication_history;
CREATE POLICY "Admins read publication history"
  ON public.course_publication_history FOR SELECT
  TO authenticated
  USING (public.is_admin_user());

DROP POLICY IF EXISTS "Admins insert publication history" ON public.course_publication_history;
CREATE POLICY "Admins insert publication history"
  ON public.course_publication_history FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin_user());

-- 3. Server-Side Validated Publication & Lifecycle RPC
CREATE OR REPLACE FUNCTION public.publish_course_validated(
  p_course_id UUID,
  p_action TEXT DEFAULT 'published',
  p_notes TEXT DEFAULT NULL,
  p_summary JSONB DEFAULT '{}'::jsonb
)
RETURNS public.courses AS $$
DECLARE
  v_course public.courses%ROWTYPE;
  v_prev_status TEXT;
  v_next_status TEXT;
  v_next_version INTEGER;
  v_module_count INTEGER := 0;
  v_lesson_count INTEGER := 0;
  v_empty_quiz_count INTEGER := 0;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only authorized administrators may change course publication status.';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not found.';
  END IF;

  v_prev_status := v_course.publication_status;
  v_next_version := COALESCE(v_course.version_number, 1);

  IF p_action = 'published' THEN
    -- Server-side critical validation before publishing
    IF NULLIF(trim(COALESCE(v_course.title, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Cannot publish: Course title is required.';
    END IF;
    IF NULLIF(trim(COALESCE(v_course.slug, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Cannot publish: Course slug is required.';
    END IF;
    IF NULLIF(trim(COALESCE(v_course.short_description, v_course.full_description, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Cannot publish: Course description is required.';
    END IF;
    IF v_course.category_id IS NULL THEN
      RAISE EXCEPTION 'Cannot publish: Course category is required.';
    END IF;
    IF NULLIF(trim(COALESCE(v_course.thumbnail_url, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Cannot publish: Course thumbnail is required.';
    END IF;

    SELECT COUNT(*) INTO v_module_count FROM public.course_modules WHERE course_id = p_course_id;
    IF v_module_count = 0 THEN
      RAISE EXCEPTION 'Cannot publish: At least one curriculum module is required.';
    END IF;

    SELECT COUNT(*) INTO v_lesson_count
    FROM public.course_lessons l
    JOIN public.course_modules m ON m.id = l.module_id
    WHERE m.course_id = p_course_id;
    IF v_lesson_count = 0 THEN
      RAISE EXCEPTION 'Cannot publish: At least one lesson is required.';
    END IF;

    SELECT COUNT(*) INTO v_empty_quiz_count
    FROM public.course_lessons l
    JOIN public.course_modules m ON m.id = l.module_id
    WHERE m.course_id = p_course_id
      AND l.lesson_type = 'quiz'
      AND COALESCE(l.is_required, true) = true
      AND (
        l.quiz_id IS NULL
        OR NOT EXISTS (SELECT 1 FROM public.quiz_questions qq WHERE qq.quiz_id = l.quiz_id)
      );
    IF v_empty_quiz_count > 0 THEN
      RAISE EXCEPTION 'Cannot publish: One or more required quiz lessons have no quiz or questions configured.';
    END IF;

    v_next_status := 'published';
    IF v_prev_status = 'published' THEN
      v_next_version := v_next_version + 1;
    END IF;

    UPDATE public.courses
    SET
      publication_status = 'published',
      version_number = v_next_version,
      published_at = COALESCE(published_at, now()),
      archived_at = NULL,
      review_status = CASE WHEN review_status = 'pending_review' THEN 'approved' ELSE review_status END,
      updated_by = auth.uid(),
      updated_at = now()
    WHERE id = p_course_id
    RETURNING * INTO v_course;

  ELSIF p_action = 'unpublished' THEN
    v_next_status := 'unpublished';
    UPDATE public.courses
    SET publication_status = 'unpublished', updated_by = auth.uid(), updated_at = now()
    WHERE id = p_course_id
    RETURNING * INTO v_course;

  ELSIF p_action = 'archived' THEN
    v_next_status := 'archived';
    UPDATE public.courses
    SET publication_status = 'archived', archived_at = now(), updated_by = auth.uid(), updated_at = now()
    WHERE id = p_course_id
    RETURNING * INTO v_course;

  ELSIF p_action = 'restored' THEN
    v_next_status := 'draft';
    UPDATE public.courses
    SET publication_status = 'draft', archived_at = NULL, updated_by = auth.uid(), updated_at = now()
    WHERE id = p_course_id
    RETURNING * INTO v_course;

  ELSE
    RAISE EXCEPTION 'Unsupported publication action: %', p_action;
  END IF;

  INSERT INTO public.course_publication_history (
    course_id, version_number, action, previous_status, new_status, actor_id, summary, notes
  )
  VALUES (
    p_course_id, v_next_version, p_action, v_prev_status, v_next_status, auth.uid(), COALESCE(p_summary, '{}'::jsonb), p_notes
  );

  RETURN v_course;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.publish_course_validated(UUID, TEXT, TEXT, JSONB) TO authenticated;

-- 4. Admin Review Workflow RPC
CREATE OR REPLACE FUNCTION public.review_course_submission(
  p_course_id UUID,
  p_review_status TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS public.courses AS $$
DECLARE
  v_course public.courses%ROWTYPE;
  v_action TEXT;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only administrators may update course review status.';
  END IF;

  IF p_review_status NOT IN ('none', 'pending_review', 'changes_requested', 'approved') THEN
    RAISE EXCEPTION 'Invalid review status: %', p_review_status;
  END IF;

  UPDATE public.courses
  SET
    review_status = p_review_status,
    review_notes = COALESCE(p_notes, review_notes),
    reviewed_by = auth.uid(),
    reviewed_at = now(),
    updated_by = auth.uid(),
    updated_at = now()
  WHERE id = p_course_id
  RETURNING * INTO v_course;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not found.';
  END IF;

  v_action := CASE p_review_status
    WHEN 'pending_review' THEN 'submitted_for_review'
    WHEN 'changes_requested' THEN 'changes_requested'
    WHEN 'approved' THEN 'approved'
    ELSE 'revalidated'
  END;

  INSERT INTO public.course_publication_history (
    course_id, version_number, action, previous_status, new_status, actor_id, notes
  )
  VALUES (
    p_course_id, COALESCE(v_course.version_number, 1), v_action, v_course.publication_status, v_course.publication_status, auth.uid(), p_notes
  );

  RETURN v_course;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.review_course_submission(UUID, TEXT, TEXT) TO authenticated;
