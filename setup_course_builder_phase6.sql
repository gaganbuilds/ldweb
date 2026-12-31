-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 6 MIGRATION
-- Practical Exercises & Interactive Learning Engine
-- Safe, idempotent migration extending course_lessons and adding
-- practical_exercises, exercise_test_cases, exercise_hints,
-- exercise_submissions, and exercise_hint_reveals.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Practical Exercises
CREATE TABLE IF NOT EXISTS public.practical_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  module_id UUID REFERENCES public.course_modules(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES public.course_lessons(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  short_description TEXT DEFAULT '',
  problem_statement TEXT NOT NULL DEFAULT '',
  instructions TEXT DEFAULT '',
  exercise_type TEXT NOT NULL DEFAULT 'coding' CHECK (
    exercise_type IN (
      'coding', 'text', 'multi_step', 'sql',
      'frontend_preview', 'debugging', 'output_prediction', 'terminal'
    )
  ),
  programming_language TEXT NOT NULL DEFAULT 'python',
  difficulty TEXT NOT NULL DEFAULT 'Beginner' CHECK (
    difficulty IN ('Beginner', 'Intermediate', 'Advanced')
  ),
  estimated_duration TEXT,
  learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  starter_code TEXT DEFAULT '',
  expected_solution TEXT DEFAULT '',
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  max_marks NUMERIC(6, 2) NOT NULL DEFAULT 10,
  passing_marks NUMERIC(6, 2) NOT NULL DEFAULT 6,
  max_attempts INTEGER NOT NULL DEFAULT 5 CHECK (max_attempts >= 1),
  time_limit_seconds INTEGER,
  hints_enabled BOOLEAN NOT NULL DEFAULT true,
  reveal_solution_after_completion BOOLEAN NOT NULL DEFAULT true,
  is_mandatory BOOLEAN NOT NULL DEFAULT true,
  contributes_to_progress BOOLEAN NOT NULL DEFAULT true,
  execution_provider TEXT NOT NULL DEFAULT 'judge0' CHECK (
    execution_provider IN ('judge0', 'sandbox_iframe', 'manual')
  ),
  execution_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  publication_status TEXT NOT NULL DEFAULT 'draft' CHECK (
    publication_status IN ('draft', 'published', 'archived')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_practical_exercises_course ON public.practical_exercises (course_id, publication_status);

ALTER TABLE public.practical_exercises ENABLE ROW LEVEL SECURITY;

-- Admin-only direct table access (protects expected_solution; students use get_exercise_for_student RPC)
DROP POLICY IF EXISTS "Admins manage practical exercises" ON public.practical_exercises;
CREATE POLICY "Admins manage practical exercises"
  ON public.practical_exercises
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 2. Exercise Test Cases (Admin-only direct access; hidden tests never sent to browser)
CREATE TABLE IF NOT EXISTS public.exercise_test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id UUID NOT NULL REFERENCES public.practical_exercises(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Test Case',
  description TEXT DEFAULT '',
  input_data TEXT DEFAULT '',
  expected_output TEXT NOT NULL DEFAULT '',
  marks NUMERIC(6, 2) NOT NULL DEFAULT 1,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'hidden')),
  timeout_seconds INTEGER NOT NULL DEFAULT 5,
  match_mode TEXT NOT NULL DEFAULT 'trimmed' CHECK (match_mode IN ('trimmed', 'exact')),
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exercise_test_cases_ex ON public.exercise_test_cases (exercise_id, display_order);

ALTER TABLE public.exercise_test_cases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage exercise test cases" ON public.exercise_test_cases;
CREATE POLICY "Admins manage exercise test cases"
  ON public.exercise_test_cases
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 3. Exercise Hints
CREATE TABLE IF NOT EXISTS public.exercise_hints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id UUID NOT NULL REFERENCES public.practical_exercises(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  penalty_marks NUMERIC(6, 2) NOT NULL DEFAULT 0,
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exercise_hints_ex ON public.exercise_hints (exercise_id, display_order);

ALTER TABLE public.exercise_hints ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage exercise hints" ON public.exercise_hints;
CREATE POLICY "Admins manage exercise hints"
  ON public.exercise_hints
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 4. Exercise Hint Reveals
CREATE TABLE IF NOT EXISTS public.exercise_hint_reveals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.practical_exercises(id) ON DELETE CASCADE,
  hint_id UUID NOT NULL REFERENCES public.exercise_hints(id) ON DELETE CASCADE,
  revealed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, hint_id)
);

ALTER TABLE public.exercise_hint_reveals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own hint reveals" ON public.exercise_hint_reveals;
CREATE POLICY "Students read own hint reveals"
  ON public.exercise_hint_reveals
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());

-- 5. Exercise Submissions (Drafts + Evaluated Attempts)
CREATE TABLE IF NOT EXISTS public.exercise_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id UUID NOT NULL REFERENCES public.practical_exercises(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  submitted_code TEXT DEFAULT '',
  submitted_text TEXT DEFAULT '',
  step_progress JSONB NOT NULL DEFAULT '[]'::jsonb,
  execution_status TEXT NOT NULL DEFAULT 'not_run' CHECK (
    execution_status IN ('not_run', 'pending', 'passed', 'failed', 'error')
  ),
  evaluation_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    evaluation_status IN ('draft', 'pending', 'approved', 'revision_requested', 'rejected')
  ),
  marks_awarded NUMERIC(6, 2) NOT NULL DEFAULT 0,
  max_marks NUMERIC(6, 2) NOT NULL DEFAULT 10,
  test_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  feedback TEXT DEFAULT '',
  evaluated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  evaluated_at TIMESTAMPTZ,
  evaluation_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_draft BOOLEAN NOT NULL DEFAULT false,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exercise_submissions_user_ex ON public.exercise_submissions (user_id, exercise_id, is_draft);

ALTER TABLE public.exercise_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own exercise submissions" ON public.exercise_submissions;
CREATE POLICY "Students read own exercise submissions"
  ON public.exercise_submissions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());

DROP POLICY IF EXISTS "Admins manage exercise submissions" ON public.exercise_submissions;
CREATE POLICY "Admins manage exercise submissions"
  ON public.exercise_submissions
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 6. Link course_lessons to practical_exercises
ALTER TABLE public.course_lessons
  ADD COLUMN IF NOT EXISTS exercise_id UUID REFERENCES public.practical_exercises(id) ON DELETE SET NULL;

-- 7. Student RPC: Safe Exercise Retrieval (strips expected_solution & hidden tests)
CREATE OR REPLACE FUNCTION public.get_exercise_for_student(p_exercise_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_ex public.practical_exercises%ROWTYPE;
  v_public_tests JSONB;
  v_hints JSONB;
  v_draft JSONB;
  v_submissions JSONB;
  v_completed BOOLEAN := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_ex FROM public.practical_exercises WHERE id = p_exercise_id;
  IF NOT FOUND OR (v_ex.publication_status <> 'published' AND NOT public.is_admin_user()) THEN
    RAISE EXCEPTION 'Exercise not found or unpublished.';
  END IF;

  IF v_ex.course_id IS NOT NULL AND NOT public.can_access_course(v_ex.course_id) THEN
    RAISE EXCEPTION 'Course enrollment required to access this exercise.';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.exercise_submissions s
    WHERE s.exercise_id = p_exercise_id
      AND s.user_id = v_user_id
      AND s.is_draft = false
      AND (s.evaluation_status = 'approved' OR s.execution_status = 'passed')
  ) INTO v_completed;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', tc.id,
      'title', tc.title,
      'description', tc.description,
      'input_data', tc.input_data,
      'expected_output', tc.expected_output,
      'marks', tc.marks
    ) ORDER BY tc.display_order ASC
  ), '[]'::jsonb)
  INTO v_public_tests
  FROM public.exercise_test_cases tc
  WHERE tc.exercise_id = p_exercise_id AND tc.visibility = 'public';

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', h.id,
      'title', h.title,
      'penalty_marks', h.penalty_marks,
      'revealed', (r.id IS NOT NULL),
      'content', CASE WHEN r.id IS NOT NULL THEN h.content ELSE NULL END
    ) ORDER BY h.display_order ASC
  ), '[]'::jsonb)
  INTO v_hints
  FROM public.exercise_hints h
  LEFT JOIN public.exercise_hint_reveals r
    ON r.hint_id = h.id AND r.user_id = v_user_id
  WHERE h.exercise_id = p_exercise_id;

  SELECT to_jsonb(d) INTO v_draft
  FROM public.exercise_submissions d
  WHERE d.exercise_id = p_exercise_id AND d.user_id = v_user_id AND d.is_draft = true
  ORDER BY d.updated_at DESC
  LIMIT 1;

  SELECT COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.submitted_at DESC), '[]'::jsonb)
  INTO v_submissions
  FROM public.exercise_submissions s
  WHERE s.exercise_id = p_exercise_id AND s.user_id = v_user_id AND s.is_draft = false;

  RETURN jsonb_build_object(
    'exercise', jsonb_build_object(
      'id', v_ex.id,
      'course_id', v_ex.course_id,
      'lesson_id', v_ex.lesson_id,
      'title', v_ex.title,
      'short_description', v_ex.short_description,
      'problem_statement', v_ex.problem_statement,
      'instructions', v_ex.instructions,
      'exercise_type', v_ex.exercise_type,
      'programming_language', v_ex.programming_language,
      'difficulty', v_ex.difficulty,
      'estimated_duration', v_ex.estimated_duration,
      'learning_objectives', v_ex.learning_objectives,
      'starter_code', v_ex.starter_code,
      'steps', v_ex.steps,
      'max_marks', v_ex.max_marks,
      'passing_marks', v_ex.passing_marks,
      'max_attempts', v_ex.max_attempts,
      'time_limit_seconds', v_ex.time_limit_seconds,
      'hints_enabled', v_ex.hints_enabled,
      'execution_provider', v_ex.execution_provider,
      'expected_solution', CASE
        WHEN (v_completed AND v_ex.reveal_solution_after_completion) OR public.is_admin_user()
        THEN v_ex.expected_solution
        ELSE NULL
      END
    ),
    'public_tests', v_public_tests,
    'hints', v_hints,
    'draft', v_draft,
    'submissions', v_submissions
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_exercise_for_student(UUID) TO authenticated;

-- 8. Student RPC: Reveal Hint
CREATE OR REPLACE FUNCTION public.reveal_exercise_hint(p_hint_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_hint public.exercise_hints%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_hint FROM public.exercise_hints WHERE id = p_hint_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hint not found.';
  END IF;

  INSERT INTO public.exercise_hint_reveals (user_id, exercise_id, hint_id)
  VALUES (v_user_id, v_hint.exercise_id, v_hint.id)
  ON CONFLICT (user_id, hint_id) DO NOTHING;

  RETURN jsonb_build_object(
    'id', v_hint.id,
    'title', v_hint.title,
    'content', v_hint.content,
    'penalty_marks', v_hint.penalty_marks,
    'revealed', true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.reveal_exercise_hint(UUID) TO authenticated;

-- 9. Student RPC: Save Draft
CREATE OR REPLACE FUNCTION public.save_exercise_draft(
  p_exercise_id UUID,
  p_code TEXT DEFAULT '',
  p_text TEXT DEFAULT '',
  p_step_progress JSONB DEFAULT '[]'::jsonb
)
RETURNS public.exercise_submissions AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_ex public.practical_exercises%ROWTYPE;
  v_existing_id UUID;
  v_row public.exercise_submissions%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_ex FROM public.practical_exercises WHERE id = p_exercise_id;
  IF NOT FOUND OR (v_ex.publication_status <> 'published' AND NOT public.is_admin_user()) THEN
    RAISE EXCEPTION 'Exercise not available.';
  END IF;

  IF v_ex.course_id IS NOT NULL AND NOT public.can_access_course(v_ex.course_id) THEN
    RAISE EXCEPTION 'Course enrollment required.';
  END IF;

  SELECT id INTO v_existing_id
  FROM public.exercise_submissions
  WHERE exercise_id = p_exercise_id AND user_id = v_user_id AND is_draft = true
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    UPDATE public.exercise_submissions
    SET submitted_code = COALESCE(p_code, ''),
        submitted_text = COALESCE(p_text, ''),
        step_progress = COALESCE(p_step_progress, '[]'::jsonb),
        updated_at = now()
    WHERE id = v_existing_id
    RETURNING * INTO v_row;
  ELSE
    INSERT INTO public.exercise_submissions (
      exercise_id, user_id, course_id, submitted_code, submitted_text,
      step_progress, evaluation_status, is_draft
    )
    VALUES (
      p_exercise_id, v_user_id, v_ex.course_id, COALESCE(p_code, ''), COALESCE(p_text, ''),
      COALESCE(p_step_progress, '[]'::jsonb), 'draft', true
    )
    RETURNING * INTO v_row;
  END IF;

  RETURN v_row;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.save_exercise_draft(UUID, TEXT, TEXT, JSONB) TO authenticated;

-- 10. Student RPC: Submit Non-Code Exercise (Text / Multi-Step / Output Prediction / Frontend)
CREATE OR REPLACE FUNCTION public.submit_non_code_exercise(
  p_exercise_id UUID,
  p_code TEXT DEFAULT '',
  p_text TEXT DEFAULT '',
  p_step_progress JSONB DEFAULT '[]'::jsonb
)
RETURNS public.exercise_submissions AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_ex public.practical_exercises%ROWTYPE;
  v_attempt_count INTEGER := 0;
  v_row public.exercise_submissions%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_ex FROM public.practical_exercises WHERE id = p_exercise_id;
  IF NOT FOUND OR (v_ex.publication_status <> 'published' AND NOT public.is_admin_user()) THEN
    RAISE EXCEPTION 'Exercise not available.';
  END IF;

  IF v_ex.course_id IS NOT NULL AND NOT public.can_access_course(v_ex.course_id) THEN
    RAISE EXCEPTION 'Course enrollment required.';
  END IF;

  SELECT COUNT(*) INTO v_attempt_count
  FROM public.exercise_submissions
  WHERE exercise_id = p_exercise_id AND user_id = v_user_id AND is_draft = false;

  IF v_attempt_count >= v_ex.max_attempts THEN
    RAISE EXCEPTION 'Maximum attempts (%) reached.', v_ex.max_attempts;
  END IF;

  INSERT INTO public.exercise_submissions (
    exercise_id, user_id, course_id, attempt_number,
    submitted_code, submitted_text, step_progress,
    execution_status, evaluation_status, max_marks, is_draft
  )
  VALUES (
    p_exercise_id, v_user_id, v_ex.course_id, v_attempt_count + 1,
    COALESCE(p_code, ''), COALESCE(p_text, ''), COALESCE(p_step_progress, '[]'::jsonb),
    'not_run', 'pending', v_ex.max_marks, false
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.submit_non_code_exercise(UUID, TEXT, TEXT, JSONB) TO authenticated;

-- 11. Admin RPC: Grade Manual Exercise Submission
CREATE OR REPLACE FUNCTION public.grade_exercise_submission(
  p_submission_id UUID,
  p_decision TEXT,
  p_marks_awarded NUMERIC,
  p_feedback TEXT DEFAULT ''
)
RETURNS public.exercise_submissions AS $$
DECLARE
  v_sub public.exercise_submissions%ROWTYPE;
  v_ex public.practical_exercises%ROWTYPE;
  v_clamped NUMERIC;
  v_audit JSONB;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  IF p_decision NOT IN ('approved', 'revision_requested', 'rejected') THEN
    RAISE EXCEPTION 'Invalid evaluation decision.';
  END IF;

  SELECT * INTO v_sub FROM public.exercise_submissions WHERE id = p_submission_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Submission not found.';
  END IF;

  SELECT * INTO v_ex FROM public.practical_exercises WHERE id = v_sub.exercise_id;
  v_clamped := LEAST(GREATEST(0, COALESCE(p_marks_awarded, 0)), GREATEST(v_ex.max_marks, 0));

  v_audit := jsonb_build_object(
    'evaluator_id', auth.uid(),
    'evaluated_at', now(),
    'decision', p_decision,
    'previous_marks', v_sub.marks_awarded,
    'new_marks', v_clamped,
    'feedback', COALESCE(p_feedback, '')
  );

  UPDATE public.exercise_submissions
  SET
    evaluation_status = p_decision,
    marks_awarded = v_clamped,
    feedback = COALESCE(p_feedback, ''),
    evaluated_by = auth.uid(),
    evaluated_at = now(),
    evaluation_history = COALESCE(evaluation_history, '[]'::jsonb) || v_audit,
    updated_at = now()
  WHERE id = p_submission_id
  RETURNING * INTO v_sub;

  -- Complete linked lesson when approved and exercise contributes to course progress
  IF p_decision = 'approved' AND v_ex.contributes_to_progress AND v_ex.lesson_id IS NOT NULL AND v_ex.course_id IS NOT NULL THEN
    INSERT INTO public.student_lesson_progress (user_id, course_id, lesson_id, status, progress_percent, started_at, completed_at)
    VALUES (v_sub.user_id, v_ex.course_id, v_ex.lesson_id, 'completed', 100, now(), now())
    ON CONFLICT (user_id, lesson_id) DO UPDATE SET
      status = 'completed',
      progress_percent = 100,
      completed_at = COALESCE(public.student_lesson_progress.completed_at, now()),
      updated_at = now();

    PERFORM public.recalculate_course_progress(v_sub.user_id, v_ex.course_id);
  END IF;

  RETURN v_sub;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.grade_exercise_submission(UUID, TEXT, NUMERIC, TEXT) TO authenticated;
