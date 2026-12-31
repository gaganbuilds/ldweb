-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 5 MIGRATION
-- Advanced Quiz & Assessment Builder
-- Extends existing `quizzes`, `quiz_questions`, `quiz_attempts`,
-- `quiz_attempt_answers`, and server-side scoring RPCs.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Extend public.quizzes
ALTER TABLE public.quizzes
  ADD COLUMN IF NOT EXISTS assessment_type TEXT NOT NULL DEFAULT 'lesson_quiz',
  ADD COLUMN IF NOT EXISTS estimated_duration_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS time_limit_seconds INTEGER,
  ADD COLUMN IF NOT EXISTS randomize_questions BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS randomize_answers BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS result_visibility TEXT NOT NULL DEFAULT 'immediate',
  ADD COLUMN IF NOT EXISTS answer_visibility TEXT NOT NULL DEFAULT 'after_submission',
  ADD COLUMN IF NOT EXISTS publication_status TEXT NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quizzes_assessment_type_check') THEN
    ALTER TABLE public.quizzes
      ADD CONSTRAINT quizzes_assessment_type_check
      CHECK (assessment_type IN ('lesson_quiz', 'module_assessment', 'final_assessment', 'practice_quiz', 'graded_assessment'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quizzes_result_visibility_check') THEN
    ALTER TABLE public.quizzes
      ADD CONSTRAINT quizzes_result_visibility_check
      CHECK (result_visibility IN ('immediate', 'delayed', 'manual_release'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quizzes_answer_visibility_check') THEN
    ALTER TABLE public.quizzes
      ADD CONSTRAINT quizzes_answer_visibility_check
      CHECK (answer_visibility IN ('after_submission', 'never', 'after_pass'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quizzes_publication_status_check') THEN
    ALTER TABLE public.quizzes
      ADD CONSTRAINT quizzes_publication_status_check
      CHECK (publication_status IN ('draft', 'published', 'archived'));
  END IF;
END $$;

UPDATE public.quizzes
SET publication_status = CASE WHEN is_published THEN 'published' ELSE 'draft' END
WHERE publication_status = 'draft' AND is_published = true;

CREATE INDEX IF NOT EXISTS idx_quizzes_course_status ON public.quizzes (course_id, publication_status);

-- 2. Extend public.quiz_questions (supports Question Bank + 10 question types)
ALTER TABLE public.quiz_questions
  ALTER COLUMN quiz_id DROP NOT NULL;

ALTER TABLE public.quiz_questions
  ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS instructions TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS feedback_correct TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS feedback_incorrect TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS question_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS partial_credit_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS negative_marking NUMERIC(6, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_bank_question BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS bank_status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS source_question_id UUID REFERENCES public.quiz_questions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.quiz_questions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%question_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.quiz_questions DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;

  ALTER TABLE public.quiz_questions
    ADD CONSTRAINT quiz_questions_type_check
    CHECK (question_type IN (
      'single_choice', 'multiple_choice', 'true_false', 'short_answer',
      'long_answer', 'fill_blanks', 'matching', 'ordering', 'image_based', 'code_written'
    ));

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_questions_difficulty_check') THEN
    ALTER TABLE public.quiz_questions
      ADD CONSTRAINT quiz_questions_difficulty_check
      CHECK (difficulty IN ('easy', 'medium', 'hard'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'quiz_questions_bank_status_check') THEN
    ALTER TABLE public.quiz_questions
      ADD CONSTRAINT quiz_questions_bank_status_check
      CHECK (bank_status IN ('active', 'archived'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_quiz_questions_bank ON public.quiz_questions (is_bank_question, bank_status, question_type);

-- 3. Historical Integrity & Audit Extensions on Attempts
ALTER TABLE public.quiz_attempts
  ADD COLUMN IF NOT EXISTS results_released BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS time_taken_seconds INTEGER;

ALTER TABLE public.quiz_attempt_answers
  ADD COLUMN IF NOT EXISTS question_snapshot JSONB,
  ADD COLUMN IF NOT EXISTS grading_history JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 4. Atomic Question Reorder RPC
CREATE OR REPLACE FUNCTION public.reorder_quiz_questions(
  p_quiz_id UUID,
  p_ordered_question_ids UUID[]
)
RETURNS void AS $$
DECLARE
  v_idx INTEGER := 1;
  v_q_id UUID;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only administrators can reorder questions.';
  END IF;

  FOREACH v_q_id IN ARRAY p_ordered_question_ids LOOP
    UPDATE public.quiz_questions
    SET display_order = v_idx,
        updated_at = now()
    WHERE id = v_q_id AND quiz_id = p_quiz_id;
    v_idx := v_idx + 1;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5. Updated Student Quiz Retrieval (strips correct_answer, supports randomization & result visibility)
CREATE OR REPLACE FUNCTION public.get_quiz_for_student(p_quiz_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_quiz public.quizzes%ROWTYPE;
  v_questions JSONB;
  v_attempts JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_quiz FROM public.quizzes WHERE id = p_quiz_id;
  IF NOT FOUND OR ((NOT v_quiz.is_published OR v_quiz.publication_status <> 'published') AND NOT public.is_admin_user()) THEN
    RAISE EXCEPTION 'Quiz not found or unpublished.';
  END IF;

  IF v_quiz.course_id IS NOT NULL AND NOT public.can_access_course(v_quiz.course_id) THEN
    RAISE EXCEPTION 'Course enrollment required to take this quiz.';
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', q.id,
      'question_type', q.question_type,
      'question_text', q.question_text,
      'instructions', q.instructions,
      'options', CASE
        WHEN v_quiz.randomize_answers AND jsonb_typeof(q.options) = 'array' AND q.question_type IN ('single_choice', 'multiple_choice', 'image_based')
        THEN (SELECT COALESCE(jsonb_agg(opt ORDER BY random()), '[]'::jsonb) FROM jsonb_array_elements(q.options) AS opt)
        ELSE q.options
      END,
      'question_config', COALESCE(q.question_config, '{}'::jsonb) - 'accepted_answers',
      'points', q.points,
      'difficulty', q.difficulty,
      'display_order', q.display_order
    )
    ORDER BY CASE WHEN v_quiz.randomize_questions THEN random() ELSE q.display_order END ASC
  ), '[]'::jsonb)
  INTO v_questions
  FROM public.quiz_questions q
  WHERE q.quiz_id = p_quiz_id;

  SELECT COALESCE(jsonb_agg(
    CASE
      WHEN v_quiz.result_visibility = 'manual_release' AND a.results_released = false AND NOT public.is_admin_user()
      THEN jsonb_build_object(
        'id', a.id,
        'attempt_number', a.attempt_number,
        'submitted_at', a.submitted_at,
        'results_released', false,
        'needs_review', true
      )
      ELSE to_jsonb(a)
    END
    ORDER BY a.submitted_at DESC
  ), '[]'::jsonb)
  INTO v_attempts
  FROM public.quiz_attempts a
  WHERE a.quiz_id = p_quiz_id AND a.user_id = v_user_id;

  RETURN jsonb_build_object(
    'quiz', to_jsonb(v_quiz),
    'questions', v_questions,
    'attempts', v_attempts
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 6. Updated Server-Side Scoring & Snapshot Persistence
CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(
  p_quiz_id UUID,
  p_answers JSONB,
  p_time_taken_seconds INTEGER DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_quiz public.quizzes%ROWTYPE;
  v_attempt_count INTEGER;
  v_q RECORD;
  v_user_ans JSONB;
  v_is_correct BOOLEAN;
  v_pts NUMERIC := 0;
  v_earned NUMERIC := 0;
  v_possible NUMERIC := 0;
  v_needs_review BOOLEAN := false;
  v_score NUMERIC := 0;
  v_passed BOOLEAN := false;
  v_attempt public.quiz_attempts%ROWTYPE;
  v_review JSONB := '[]'::jsonb;
  v_total_correct INTEGER := 0;
  v_user_correct INTEGER := 0;
  v_user_wrong INTEGER := 0;
  v_idx INTEGER := 0;
  v_elem TEXT;
  v_expected_elem TEXT;
  v_case_sensitive BOOLEAN;
  v_snapshot JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_quiz FROM public.quizzes WHERE id = p_quiz_id;
  IF NOT FOUND OR ((NOT v_quiz.is_published OR v_quiz.publication_status <> 'published') AND NOT public.is_admin_user()) THEN
    RAISE EXCEPTION 'Quiz not available.';
  END IF;

  IF v_quiz.course_id IS NOT NULL AND NOT public.can_access_course(v_quiz.course_id) THEN
    RAISE EXCEPTION 'Course enrollment required.';
  END IF;

  SELECT COUNT(*) INTO v_attempt_count
  FROM public.quiz_attempts
  WHERE quiz_id = p_quiz_id AND user_id = v_user_id;

  IF v_attempt_count >= v_quiz.max_attempts THEN
    RAISE EXCEPTION 'Maximum attempts (%) reached for this quiz.', v_quiz.max_attempts;
  END IF;

  INSERT INTO public.quiz_attempts (
    quiz_id, user_id, course_id, attempt_number,
    results_released, time_taken_seconds
  )
  VALUES (
    p_quiz_id, v_user_id, v_quiz.course_id, v_attempt_count + 1,
    (v_quiz.result_visibility <> 'manual_release'), p_time_taken_seconds
  )
  RETURNING * INTO v_attempt;

  FOR v_q IN
    SELECT * FROM public.quiz_questions WHERE quiz_id = p_quiz_id ORDER BY display_order ASC
  LOOP
    v_possible := v_possible + v_q.points;
    v_user_ans := p_answers -> (v_q.id::text);
    v_is_correct := NULL;
    v_pts := 0;

    v_snapshot := jsonb_build_object(
      'question_type', v_q.question_type,
      'question_text', v_q.question_text,
      'options', v_q.options,
      'points', v_q.points,
      'difficulty', v_q.difficulty
    );

    IF v_q.question_type IN ('single_choice', 'true_false', 'image_based') THEN
      IF v_user_ans IS NOT NULL AND v_user_ans = v_q.correct_answer THEN
        v_is_correct := true;
        v_pts := v_q.points;
      ELSE
        v_is_correct := false;
        IF v_user_ans IS NOT NULL AND COALESCE(v_q.negative_marking, 0) > 0 THEN
          v_pts := -v_q.negative_marking;
        END IF;
      END IF;

    ELSIF v_q.question_type = 'multiple_choice' THEN
      IF jsonb_typeof(v_q.correct_answer) = 'array' AND jsonb_typeof(v_user_ans) = 'array' THEN
        SELECT COUNT(*) INTO v_total_correct FROM jsonb_array_elements_text(v_q.correct_answer);
        SELECT COUNT(*) INTO v_user_correct
        FROM jsonb_array_elements_text(v_user_ans) u
        WHERE u IN (SELECT jsonb_array_elements_text(v_q.correct_answer));
        SELECT COUNT(*) INTO v_user_wrong
        FROM jsonb_array_elements_text(v_user_ans) u
        WHERE u NOT IN (SELECT jsonb_array_elements_text(v_q.correct_answer));

        IF v_user_correct = v_total_correct AND v_user_wrong = 0 THEN
          v_is_correct := true;
          v_pts := v_q.points;
        ELSIF v_q.partial_credit_enabled AND v_total_correct > 0 AND v_user_correct > v_user_wrong THEN
          v_is_correct := false;
          v_pts := ROUND(((v_user_correct - v_user_wrong)::numeric / v_total_correct) * v_q.points, 2);
        ELSE
          v_is_correct := false;
          IF COALESCE(v_q.negative_marking, 0) > 0 THEN
            v_pts := -v_q.negative_marking;
          END IF;
        END IF;
      ELSE
        v_is_correct := false;
      END IF;

    ELSIF v_q.question_type IN ('ordering', 'fill_blanks') THEN
      IF jsonb_typeof(v_q.correct_answer) = 'array' AND jsonb_typeof(v_user_ans) = 'array' THEN
        v_total_correct := jsonb_array_length(v_q.correct_answer);
        v_user_correct := 0;
        v_case_sensitive := COALESCE((v_q.question_config ->> 'case_sensitive')::boolean, false);
        FOR v_idx IN 0..(GREATEST(v_total_correct - 1, -1)) LOOP
          v_expected_elem := v_q.correct_answer ->> v_idx;
          v_elem := v_user_ans ->> v_idx;
          IF v_elem IS NOT NULL AND (
            (v_case_sensitive AND trim(v_elem) = trim(v_expected_elem))
            OR (NOT v_case_sensitive AND lower(trim(v_elem)) = lower(trim(v_expected_elem)))
          ) THEN
            v_user_correct := v_user_correct + 1;
          END IF;
        END LOOP;

        IF v_total_correct > 0 AND v_user_correct = v_total_correct THEN
          v_is_correct := true;
          v_pts := v_q.points;
        ELSIF v_q.partial_credit_enabled AND v_total_correct > 0 AND v_user_correct > 0 THEN
          v_is_correct := false;
          v_pts := ROUND((v_user_correct::numeric / v_total_correct) * v_q.points, 2);
        ELSE
          v_is_correct := false;
        END IF;
      ELSE
        v_is_correct := false;
      END IF;

    ELSIF v_q.question_type = 'matching' THEN
      IF jsonb_typeof(v_q.correct_answer) = 'object' AND jsonb_typeof(v_user_ans) = 'object' THEN
        SELECT COUNT(*) INTO v_total_correct FROM jsonb_object_keys(v_q.correct_answer);
        SELECT COUNT(*) INTO v_user_correct
        FROM jsonb_each_text(v_q.correct_answer) e
        WHERE (v_user_ans ->> e.key) = e.value;

        IF v_total_correct > 0 AND v_user_correct = v_total_correct THEN
          v_is_correct := true;
          v_pts := v_q.points;
        ELSIF v_q.partial_credit_enabled AND v_total_correct > 0 AND v_user_correct > 0 THEN
          v_is_correct := false;
          v_pts := ROUND((v_user_correct::numeric / v_total_correct) * v_q.points, 2);
        ELSE
          v_is_correct := false;
        END IF;
      ELSE
        v_is_correct := false;
      END IF;

    ELSIF v_q.question_type = 'short_answer' AND COALESCE((v_q.question_config ->> 'auto_grade')::boolean, false) THEN
      IF v_user_ans IS NOT NULL AND lower(trim(v_user_ans #>> '{}')) = lower(trim(v_q.correct_answer #>> '{}')) THEN
        v_is_correct := true;
        v_pts := v_q.points;
      ELSE
        v_is_correct := false;
      END IF;

    ELSE
      -- long_answer, code_written, or manual-review short_answer
      v_needs_review := true;
    END IF;

    v_earned := v_earned + v_pts;

    INSERT INTO public.quiz_attempt_answers (
      attempt_id, question_id, selected_answer, is_correct, points_awarded, question_snapshot
    )
    VALUES (
      v_attempt.id, v_q.id, v_user_ans, v_is_correct, v_pts, v_snapshot
    );

    IF v_quiz.show_correct_answers AND v_quiz.answer_visibility <> 'never' AND v_quiz.result_visibility = 'immediate' THEN
      v_review := v_review || jsonb_build_object(
        'question_id', v_q.id,
        'is_correct', v_is_correct,
        'correct_answer', v_q.correct_answer,
        'explanation', v_q.explanation
      );
    END IF;
  END LOOP;

  v_earned := GREATEST(0, v_earned);
  IF v_possible > 0 THEN
    v_score := ROUND((v_earned / v_possible) * 100, 2);
  END IF;
  v_passed := (NOT v_needs_review AND v_score >= v_quiz.passing_score);

  UPDATE public.quiz_attempts
  SET
    score_percent = v_score,
    points_earned = v_earned,
    points_possible = v_possible,
    passed = v_passed,
    needs_review = v_needs_review
  WHERE id = v_attempt.id
  RETURNING * INTO v_attempt;

  IF v_passed AND v_quiz.lesson_id IS NOT NULL AND v_quiz.course_id IS NOT NULL THEN
    PERFORM public.upsert_lesson_progress(v_quiz.course_id, v_quiz.lesson_id, 'completed', 100, 0);
  END IF;

  RETURN jsonb_build_object(
    'attempt', CASE
      WHEN v_quiz.result_visibility = 'manual_release' THEN jsonb_build_object(
        'id', v_attempt.id,
        'attempt_number', v_attempt.attempt_number,
        'results_released', false,
        'needs_review', true
      )
      ELSE to_jsonb(v_attempt)
    END,
    'review', v_review
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(UUID, JSONB, INTEGER) TO authenticated;

-- 7. Updated Manual Grading RPC with Max-Marks Validation & Audit History
CREATE OR REPLACE FUNCTION public.grade_quiz_answer(
  p_attempt_id UUID,
  p_question_id UUID,
  p_is_correct BOOLEAN,
  p_points_awarded NUMERIC,
  p_reviewer_notes TEXT DEFAULT ''
)
RETURNS public.quiz_attempts AS $$
DECLARE
  v_attempt public.quiz_attempts%ROWTYPE;
  v_quiz public.quizzes%ROWTYPE;
  v_max_pts NUMERIC := 0;
  v_prev_pts NUMERIC := 0;
  v_clamped_pts NUMERIC := 0;
  v_earned NUMERIC;
  v_pending INTEGER;
  v_score NUMERIC := 0;
  v_passed BOOLEAN := false;
  v_audit_entry JSONB;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  SELECT COALESCE(q.points, 0) INTO v_max_pts
  FROM public.quiz_questions q
  WHERE q.id = p_question_id;

  SELECT COALESCE(points_awarded, 0) INTO v_prev_pts
  FROM public.quiz_attempt_answers
  WHERE attempt_id = p_attempt_id AND question_id = p_question_id;

  v_clamped_pts := LEAST(GREATEST(0, COALESCE(p_points_awarded, 0)), GREATEST(v_max_pts, 0));

  v_audit_entry := jsonb_build_object(
    'evaluator_id', auth.uid(),
    'evaluated_at', now(),
    'previous_points', v_prev_pts,
    'new_points', v_clamped_pts,
    'notes', COALESCE(p_reviewer_notes, '')
  );

  UPDATE public.quiz_attempt_answers
  SET
    is_correct = p_is_correct,
    points_awarded = v_clamped_pts,
    reviewer_notes = p_reviewer_notes,
    reviewed_by = auth.uid(),
    reviewed_at = now(),
    grading_history = COALESCE(grading_history, '[]'::jsonb) || v_audit_entry
  WHERE attempt_id = p_attempt_id AND question_id = p_question_id;

  SELECT * INTO v_attempt FROM public.quiz_attempts WHERE id = p_attempt_id;
  SELECT * INTO v_quiz FROM public.quizzes WHERE id = v_attempt.quiz_id;

  SELECT COALESCE(SUM(points_awarded), 0),
         COUNT(*) FILTER (WHERE is_correct IS NULL)
  INTO v_earned, v_pending
  FROM public.quiz_attempt_answers
  WHERE attempt_id = p_attempt_id;

  v_earned := GREATEST(0, v_earned);
  IF v_attempt.points_possible > 0 THEN
    v_score := ROUND((v_earned / v_attempt.points_possible) * 100, 2);
  END IF;

  v_passed := (v_pending = 0 AND v_score >= v_quiz.passing_score);

  UPDATE public.quiz_attempts
  SET
    points_earned = v_earned,
    score_percent = v_score,
    needs_review = (v_pending > 0),
    passed = v_passed
  WHERE id = p_attempt_id
  RETURNING * INTO v_attempt;

  IF v_passed AND v_quiz.lesson_id IS NOT NULL AND v_quiz.course_id IS NOT NULL THEN
    INSERT INTO public.student_lesson_progress (user_id, course_id, lesson_id, status, progress_percent, started_at, completed_at)
    VALUES (v_attempt.user_id, v_quiz.course_id, v_quiz.lesson_id, 'completed', 100, now(), now())
    ON CONFLICT (user_id, lesson_id) DO UPDATE SET
      status = 'completed',
      progress_percent = 100,
      completed_at = COALESCE(public.student_lesson_progress.completed_at, now()),
      updated_at = now();

    PERFORM public.recalculate_course_progress(v_attempt.user_id, v_quiz.course_id);
  END IF;

  RETURN v_attempt;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
