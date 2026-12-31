-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 7 MIGRATION
-- Advanced Projects, Assignments & Evaluation Builder
-- Safely extends existing Phase 4 `projects`, `project_rubric_criteria`,
-- `project_submissions`, `course_lessons`, and `evaluate_project_submission`.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Extend public.projects
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS thumbnail_url TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS instructions_rich TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS evaluation_config JSONB NOT NULL DEFAULT '{"passing_score": 60, "total_marks": 100, "require_feedback": true}'::jsonb,
  ADD COLUMN IF NOT EXISTS max_attempts INTEGER NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS allow_resubmission BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS late_submission_policy TEXT NOT NULL DEFAULT 'allow_with_note',
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.projects'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%project_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.projects DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;

  ALTER TABLE public.projects
    ADD CONSTRAINT projects_project_type_check
    CHECK (project_type IN (
      'guided', 'independent', 'capstone', 'coding_assignment',
      'case_study', 'research', 'portfolio', 'design',
      'written', 'practical', 'file_based'
    ));
END $$;

-- 2. Extend public.project_rubric_criteria
ALTER TABLE public.project_rubric_criteria
  ADD COLUMN IF NOT EXISTS weight_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS performance_levels JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS evaluation_instructions TEXT DEFAULT '';

-- 3. Extend public.project_submissions
ALTER TABLE public.project_submissions
  ADD COLUMN IF NOT EXISTS deliverable_responses JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS milestone_progress JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS structured_feedback JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 4. Link course_lessons to projects
ALTER TABLE public.course_lessons
  ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL;

-- 5. Extend evaluate_project_submission RPC (backward compatible 6th optional parameter + server-side score clamping)
CREATE OR REPLACE FUNCTION public.evaluate_project_submission(
  p_submission_id UUID,
  p_decision TEXT,
  p_scores JSONB,
  p_student_feedback TEXT DEFAULT '',
  p_private_notes TEXT DEFAULT '',
  p_structured_feedback JSONB DEFAULT '{}'::jsonb
)
RETURNS public.project_submissions AS $$
DECLARE
  v_sub public.project_submissions%ROWTYPE;
  v_proj public.projects%ROWTYPE;
  v_total_earned NUMERIC := 0;
  v_total_max NUMERIC := 0;
  v_item JSONB;
  v_max INTEGER;
  v_awarded NUMERIC;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  IF p_decision NOT IN ('under_review', 'needs_revision', 'approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid evaluation decision.';
  END IF;

  SELECT * INTO v_sub FROM public.project_submissions WHERE id = p_submission_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Submission not found.';
  END IF;

  SELECT * INTO v_proj FROM public.projects WHERE id = v_sub.project_id;

  DELETE FROM public.project_evaluation_scores WHERE submission_id = p_submission_id;

  IF p_scores IS NOT NULL AND jsonb_typeof(p_scores) = 'array' THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_scores)
    LOOP
      v_max := GREATEST(1, COALESCE((v_item->>'max_score')::integer, 20));
      v_awarded := LEAST(GREATEST(0, COALESCE((v_item->>'awarded_score')::numeric, 0)), v_max);
      v_total_earned := v_total_earned + v_awarded;
      v_total_max := v_total_max + v_max;

      INSERT INTO public.project_evaluation_scores (
        submission_id, criterion_id, criterion_name, max_score, awarded_score, comments
      )
      VALUES (
        p_submission_id,
        NULLIF(v_item->>'criterion_id', '')::uuid,
        COALESCE(v_item->>'criterion_name', 'Criterion'),
        v_max,
        v_awarded,
        COALESCE(v_item->>'comments', '')
      );
    END LOOP;
  END IF;

  PERFORM set_config('app.bypass_submission_guard', 'on', true);

  UPDATE public.project_submissions
  SET
    status = p_decision,
    overall_score = CASE WHEN v_total_max > 0 THEN v_total_earned ELSE NULL END,
    max_possible_score = CASE WHEN v_total_max > 0 THEN v_total_max ELSE NULL END,
    student_feedback = p_student_feedback,
    private_reviewer_notes = p_private_notes,
    structured_feedback = COALESCE(p_structured_feedback, '{}'::jsonb),
    reviewed_by = auth.uid(),
    reviewed_at = now(),
    updated_at = now()
  WHERE id = p_submission_id
  RETURNING * INTO v_sub;

  INSERT INTO public.project_submission_history (submission_id, version, status, snapshot, feedback, actor_id)
  VALUES (
    p_submission_id,
    v_sub.version,
    p_decision,
    jsonb_build_object(
      'overall_score', v_sub.overall_score,
      'max_possible_score', v_sub.max_possible_score,
      'structured_feedback', COALESCE(p_structured_feedback, '{}'::jsonb)
    ),
    p_student_feedback,
    auth.uid()
  );

  INSERT INTO public.user_notifications (user_id, title, message, link, type)
  VALUES (
    v_sub.user_id,
    'Project Evaluation Update: ' || v_proj.title,
    CASE p_decision
      WHEN 'approved' THEN 'Your project submission was approved!'
      WHEN 'needs_revision' THEN 'Revisions requested on your project submission.'
      WHEN 'rejected' THEN 'Your project submission was not approved.'
      ELSE 'Your project submission is now under review.'
    END,
    '/projects/' || v_proj.slug,
    'project'
  );

  IF v_sub.course_id IS NOT NULL THEN
    PERFORM public.recalculate_course_progress(v_sub.user_id, v_sub.course_id);
  END IF;

  RETURN v_sub;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
