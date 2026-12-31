-- ============================================================================
-- PHASE 3: LEARNDEPTH ACADEMY — LEARNING EXPERIENCE & INTERACTIVE COURSE PLAYER
-- Safe, idempotent migration extending Phase 1 & Phase 2 tables.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Extend course_lessons with rich lesson content & video metadata
ALTER TABLE public.course_lessons ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE public.course_lessons ADD COLUMN IF NOT EXISTS video_url TEXT;
ALTER TABLE public.course_lessons ADD COLUMN IF NOT EXISTS video_provider TEXT DEFAULT 'youtube';
ALTER TABLE public.course_lessons ADD COLUMN IF NOT EXISTS rich_content TEXT DEFAULT '';
ALTER TABLE public.course_lessons ADD COLUMN IF NOT EXISTS external_url TEXT;
ALTER TABLE public.course_lessons ADD COLUMN IF NOT EXISTS is_free_preview BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.course_lessons ADD COLUMN IF NOT EXISTS quiz_id UUID;
ALTER TABLE public.course_lessons ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.course_lessons'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%lesson_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.course_lessons DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;

  ALTER TABLE public.course_lessons
    ADD CONSTRAINT course_lessons_type_check
    CHECK (lesson_type IN ('video', 'reading', 'pdf', 'presentation', 'external_resource', 'quiz', 'exercise', 'project'));
END $$;

-- 2. Extend student_enrollments with resume-lesson & certificate eligibility
ALTER TABLE public.student_enrollments
  ADD COLUMN IF NOT EXISTS last_lesson_id UUID REFERENCES public.course_lessons(id) ON DELETE SET NULL;
ALTER TABLE public.student_enrollments
  ADD COLUMN IF NOT EXISTS certificate_eligible BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.student_enrollments
  ADD COLUMN IF NOT EXISTS certificate_eligible_at TIMESTAMPTZ;

-- Protect enrollment progress/completion fields from direct client tampering
CREATE OR REPLACE FUNCTION public.protect_enrollment_progress_fields()
RETURNS trigger AS $$
BEGIN
  IF current_setting('app.bypass_enrollment_guard', true) = 'on' OR public.is_admin_user() THEN
    RETURN NEW;
  END IF;

  NEW.progress_percent := OLD.progress_percent;
  NEW.status := OLD.status;
  NEW.completed_at := OLD.completed_at;
  NEW.certificate_eligible := OLD.certificate_eligible;
  NEW.certificate_eligible_at := OLD.certificate_eligible_at;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_student_enrollments_protect ON public.student_enrollments;
CREATE TRIGGER on_student_enrollments_protect
  BEFORE UPDATE ON public.student_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.protect_enrollment_progress_fields();

-- Helper: Check if authenticated user can access a course (enrolled, free preview, or admin)
CREATE OR REPLACE FUNCTION public.can_access_course(p_course_id UUID)
RETURNS boolean AS $$
  SELECT public.is_admin_user()
  OR EXISTS (
    SELECT 1 FROM public.student_enrollments se
    WHERE se.user_id = auth.uid()
      AND se.course_id = p_course_id
      AND se.status <> 'cancelled'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

-- 3. Lesson Resources
CREATE TABLE IF NOT EXISTS public.lesson_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES public.course_lessons(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  resource_type TEXT NOT NULL DEFAULT 'pdf' CHECK (
    resource_type IN ('pdf', 'document', 'presentation', 'zip', 'code', 'link')
  ),
  file_url TEXT NOT NULL,
  storage_path TEXT,
  file_size_bytes BIGINT,
  display_order INTEGER NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lesson_resources_lesson ON public.lesson_resources (lesson_id, display_order);

ALTER TABLE public.lesson_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enrolled students read published lesson resources" ON public.lesson_resources;
CREATE POLICY "Enrolled students read published lesson resources"
  ON public.lesson_resources
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user()
    OR (
      is_published = true
      AND EXISTS (
        SELECT 1
        FROM public.course_lessons l
        JOIN public.course_modules m ON m.id = l.module_id
        WHERE l.id = lesson_resources.lesson_id
          AND l.publication_status = 'published'
          AND (l.is_free_preview = true OR public.can_access_course(m.course_id))
      )
    )
  );

DROP POLICY IF EXISTS "Admins manage lesson resources" ON public.lesson_resources;
CREATE POLICY "Admins manage lesson resources"
  ON public.lesson_resources
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- Private storage bucket for lesson resources
INSERT INTO storage.buckets (id, name, public)
VALUES ('lesson-resources', 'lesson-resources', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Admins manage lesson resource files" ON storage.objects;
CREATE POLICY "Admins manage lesson resource files"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'lesson-resources' AND public.is_admin_user())
  WITH CHECK (bucket_id = 'lesson-resources' AND public.is_admin_user());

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
        FROM public.lesson_resources lr
        JOIN public.course_lessons l ON l.id = lr.lesson_id
        JOIN public.course_modules m ON m.id = l.module_id
        WHERE lr.storage_path = storage.objects.name
          AND lr.is_published = true
          AND (l.is_free_preview = true OR public.can_access_course(m.course_id))
      )
    )
  );

-- 4. Student Lesson Progress
CREATE TABLE IF NOT EXISTS public.student_lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.course_lessons(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.student_enrollments(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (
    status IN ('not_started', 'in_progress', 'completed')
  ),
  progress_percent INTEGER NOT NULL DEFAULT 0 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  last_position_seconds INTEGER NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_course ON public.student_lesson_progress (user_id, course_id);

ALTER TABLE public.student_lesson_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own lesson progress" ON public.student_lesson_progress;
CREATE POLICY "Students read own lesson progress"
  ON public.student_lesson_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());

DROP POLICY IF EXISTS "Students insert own lesson progress" ON public.student_lesson_progress;
CREATE POLICY "Students insert own lesson progress"
  ON public.student_lesson_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.can_access_course(course_id));

DROP POLICY IF EXISTS "Students update own lesson progress" ON public.student_enrollments;
DROP POLICY IF EXISTS "Students update own lesson progress" ON public.student_lesson_progress;
CREATE POLICY "Students update own lesson progress"
  ON public.student_lesson_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user())
  WITH CHECK (auth.uid() = user_id OR public.is_admin_user());

-- 5. Student Bookmarks & Private Notes
CREATE TABLE IF NOT EXISTS public.student_lesson_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.course_lessons(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);

ALTER TABLE public.student_lesson_bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students manage own bookmarks" ON public.student_lesson_bookmarks;
CREATE POLICY "Students manage own bookmarks"
  ON public.student_lesson_bookmarks
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.student_lesson_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.course_lessons(id) ON DELETE CASCADE,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);

ALTER TABLE public.student_lesson_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students manage own notes" ON public.student_lesson_notes;
CREATE POLICY "Students manage own notes"
  ON public.student_lesson_notes
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 6. Quizzes & Assessments
CREATE TABLE IF NOT EXISTS public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  module_id UUID REFERENCES public.course_modules(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES public.course_lessons(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  instructions TEXT DEFAULT '',
  passing_score INTEGER NOT NULL DEFAULT 70 CHECK (passing_score >= 0 AND passing_score <= 100),
  max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts >= 1),
  time_limit_minutes INTEGER,
  show_correct_answers BOOLEAN NOT NULL DEFAULT true,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question_type TEXT NOT NULL DEFAULT 'single_choice' CHECK (
    question_type IN ('single_choice', 'multiple_choice', 'true_false', 'short_answer')
  ),
  question_text TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answer JSONB NOT NULL DEFAULT 'null'::jsonb,
  explanation TEXT DEFAULT '',
  points NUMERIC(6, 2) NOT NULL DEFAULT 1,
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz ON public.quiz_questions (quiz_id, display_order);

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  score_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
  points_earned NUMERIC(8, 2) NOT NULL DEFAULT 0,
  points_possible NUMERIC(8, 2) NOT NULL DEFAULT 0,
  passed BOOLEAN NOT NULL DEFAULT false,
  needs_review BOOLEAN NOT NULL DEFAULT false,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_quiz ON public.quiz_attempts (user_id, quiz_id);

CREATE TABLE IF NOT EXISTS public.quiz_attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
  selected_answer JSONB,
  is_correct BOOLEAN,
  points_awarded NUMERIC(6, 2) NOT NULL DEFAULT 0,
  reviewer_notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ
);

ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempt_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enrolled students read published quizzes" ON public.quizzes;
CREATE POLICY "Enrolled students read published quizzes"
  ON public.quizzes
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user()
    OR (is_published = true AND (course_id IS NULL OR public.can_access_course(course_id)))
  );

DROP POLICY IF EXISTS "Admins manage quizzes" ON public.quizzes;
CREATE POLICY "Admins manage quizzes"
  ON public.quizzes
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- IMPORTANT: Students CANNOT directly SELECT quiz_questions (protects correct_answer).
-- Students use get_quiz_for_student(p_quiz_id) RPC instead.
DROP POLICY IF EXISTS "Admins manage quiz questions" ON public.quiz_questions;
CREATE POLICY "Admins manage quiz questions"
  ON public.quiz_questions
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

DROP POLICY IF EXISTS "Students read own quiz attempts" ON public.quiz_attempts;
CREATE POLICY "Students read own quiz attempts"
  ON public.quiz_attempts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());

DROP POLICY IF EXISTS "Admins manage quiz attempts" ON public.quiz_attempts;
CREATE POLICY "Admins manage quiz attempts"
  ON public.quiz_attempts
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

DROP POLICY IF EXISTS "Students read own attempt answers" ON public.quiz_attempt_answers;
CREATE POLICY "Students read own attempt answers"
  ON public.quiz_attempt_answers
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user()
    OR EXISTS (
      SELECT 1 FROM public.quiz_attempts qa
      WHERE qa.id = quiz_attempt_answers.attempt_id AND qa.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins manage attempt answers" ON public.quiz_attempt_answers;
CREATE POLICY "Admins manage attempt answers"
  ON public.quiz_attempt_answers
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 7. Server-Side Progress Recalculation & Certificate Eligibility
CREATE OR REPLACE FUNCTION public.recalculate_course_progress(p_user_id UUID, p_course_id UUID)
RETURNS public.student_enrollments AS $$
DECLARE
  v_total INTEGER := 0;
  v_completed INTEGER := 0;
  v_percent INTEGER := 0;
  v_next_status TEXT;
  v_enrollment public.student_enrollments%ROWTYPE;
BEGIN
  SELECT COUNT(*) INTO v_total
  FROM public.course_lessons l
  JOIN public.course_modules m ON m.id = l.module_id
  WHERE m.course_id = p_course_id
    AND l.publication_status = 'published';

  SELECT COUNT(*) INTO v_completed
  FROM public.student_lesson_progress slp
  JOIN public.course_lessons l ON l.id = slp.lesson_id
  JOIN public.course_modules m ON m.id = l.module_id
  WHERE slp.user_id = p_user_id
    AND m.course_id = p_course_id
    AND l.publication_status = 'published'
    AND slp.status = 'completed';

  IF v_total > 0 THEN
    v_percent := LEAST(100, ROUND((v_completed::numeric / v_total::numeric) * 100)::integer);
  ELSE
    v_percent := 0;
  END IF;

  IF v_total > 0 AND v_completed >= v_total THEN
    v_next_status := 'completed';
  ELSIF v_completed > 0 THEN
    v_next_status := 'in_progress';
  ELSE
    v_next_status := 'enrolled';
  END IF;

  PERFORM set_config('app.bypass_enrollment_guard', 'on', true);

  UPDATE public.student_enrollments
  SET
    progress_percent = v_percent,
    status = CASE WHEN status = 'cancelled' THEN 'cancelled' ELSE v_next_status END,
    completed_at = CASE WHEN v_next_status = 'completed' THEN COALESCE(completed_at, now()) ELSE NULL END,
    certificate_eligible = (v_next_status = 'completed'),
    certificate_eligible_at = CASE WHEN v_next_status = 'completed' THEN COALESCE(certificate_eligible_at, now()) ELSE NULL END,
    last_accessed_at = now()
  WHERE user_id = p_user_id AND course_id = p_course_id
  RETURNING * INTO v_enrollment;

  RETURN v_enrollment;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 8. Server-Side RPC: Upsert Lesson Progress
CREATE OR REPLACE FUNCTION public.upsert_lesson_progress(
  p_course_id UUID,
  p_lesson_id UUID,
  p_status TEXT DEFAULT 'in_progress',
  p_progress_percent INTEGER DEFAULT 0,
  p_last_position_seconds INTEGER DEFAULT 0
)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_enrollment_id UUID;
  v_lesson_title TEXT;
  v_safe_status TEXT;
  v_progress public.student_lesson_progress%ROWTYPE;
  v_enrollment public.student_enrollments%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT public.can_access_course(p_course_id) THEN
    RAISE EXCEPTION 'You are not enrolled in this course.';
  END IF;

  SELECT id INTO v_enrollment_id
  FROM public.student_enrollments
  WHERE user_id = v_user_id AND course_id = p_course_id
  LIMIT 1;

  SELECT title INTO v_lesson_title FROM public.course_lessons WHERE id = p_lesson_id;

  v_safe_status := CASE
    WHEN p_status IN ('not_started', 'in_progress', 'completed') THEN p_status
    ELSE 'in_progress'
  END;

  INSERT INTO public.student_lesson_progress (
    user_id, course_id, lesson_id, enrollment_id, status, progress_percent, last_position_seconds, started_at, completed_at
  )
  VALUES (
    v_user_id,
    p_course_id,
    p_lesson_id,
    v_enrollment_id,
    v_safe_status,
    CASE WHEN v_safe_status = 'completed' THEN 100 ELSE GREATEST(0, LEAST(100, p_progress_percent)) END,
    GREATEST(0, COALESCE(p_last_position_seconds, 0)),
    now(),
    CASE WHEN v_safe_status = 'completed' THEN now() ELSE NULL END
  )
  ON CONFLICT (user_id, lesson_id) DO UPDATE SET
    status = CASE
      WHEN public.student_lesson_progress.status = 'completed' THEN 'completed'
      ELSE v_safe_status
    END,
    progress_percent = CASE
      WHEN public.student_lesson_progress.status = 'completed' OR v_safe_status = 'completed' THEN 100
      ELSE GREATEST(public.student_lesson_progress.progress_percent, LEAST(100, p_progress_percent))
    END,
    last_position_seconds = GREATEST(0, COALESCE(p_last_position_seconds, public.student_lesson_progress.last_position_seconds)),
    started_at = COALESCE(public.student_lesson_progress.started_at, now()),
    completed_at = CASE
      WHEN public.student_lesson_progress.status = 'completed' THEN public.student_lesson_progress.completed_at
      WHEN v_safe_status = 'completed' THEN now()
      ELSE NULL
    END,
    updated_at = now()
  RETURNING * INTO v_progress;

  PERFORM set_config('app.bypass_enrollment_guard', 'on', true);
  UPDATE public.student_enrollments
  SET last_lesson_id = p_lesson_id,
      last_lesson_title = COALESCE(v_lesson_title, last_lesson_title),
      last_accessed_at = now()
  WHERE id = v_enrollment_id;

  v_enrollment := public.recalculate_course_progress(v_user_id, p_course_id);

  RETURN jsonb_build_object(
    'lesson_progress', to_jsonb(v_progress),
    'enrollment', to_jsonb(v_enrollment)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.upsert_lesson_progress(UUID, UUID, TEXT, INTEGER, INTEGER) TO authenticated;

-- 9. Server-Side RPC: Fetch Quiz Safely (Strips correct_answer)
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
  IF NOT FOUND OR (NOT v_quiz.is_published AND NOT public.is_admin_user()) THEN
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
      'options', q.options,
      'points', q.points,
      'display_order', q.display_order
    ) ORDER BY q.display_order ASC
  ), '[]'::jsonb)
  INTO v_questions
  FROM public.quiz_questions q
  WHERE q.quiz_id = p_quiz_id;

  SELECT COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.submitted_at DESC), '[]'::jsonb)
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

GRANT EXECUTE ON FUNCTION public.get_quiz_for_student(UUID) TO authenticated;

-- 10. Server-Side RPC: Submit & Score Quiz Attempt
CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(p_quiz_id UUID, p_answers JSONB)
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
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_quiz FROM public.quizzes WHERE id = p_quiz_id;
  IF NOT FOUND OR (NOT v_quiz.is_published AND NOT public.is_admin_user()) THEN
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

  INSERT INTO public.quiz_attempts (quiz_id, user_id, course_id, attempt_number)
  VALUES (p_quiz_id, v_user_id, v_quiz.course_id, v_attempt_count + 1)
  RETURNING * INTO v_attempt;

  FOR v_q IN
    SELECT * FROM public.quiz_questions WHERE quiz_id = p_quiz_id ORDER BY display_order ASC
  LOOP
    v_possible := v_possible + v_q.points;
    v_user_ans := p_answers -> (v_q.id::text);
    v_is_correct := NULL;
    v_pts := 0;

    IF v_q.question_type IN ('single_choice', 'true_false') THEN
      v_is_correct := (v_user_ans IS NOT NULL AND v_user_ans = v_q.correct_answer);
      IF v_is_correct THEN
        v_pts := v_q.points;
      END IF;
    ELSIF v_q.question_type = 'multiple_choice' THEN
      -- Compare sorted string arrays
      v_is_correct := (
        v_user_ans IS NOT NULL
        AND jsonb_typeof(v_user_ans) = 'array'
        AND jsonb_typeof(v_q.correct_answer) = 'array'
        AND (
          SELECT COALESCE(array_agg(x ORDER BY x), ARRAY[]::text[])
          FROM jsonb_array_elements_text(v_user_ans) AS x
        ) = (
          SELECT COALESCE(array_agg(y ORDER BY y), ARRAY[]::text[])
          FROM jsonb_array_elements_text(v_q.correct_answer) AS y
        )
      );
      IF v_is_correct THEN
        v_pts := v_q.points;
      END IF;
    ELSIF v_q.question_type = 'short_answer' THEN
      v_needs_review := true;
    END IF;

    v_earned := v_earned + v_pts;

    INSERT INTO public.quiz_attempt_answers (
      attempt_id, question_id, selected_answer, is_correct, points_awarded
    )
    VALUES (
      v_attempt.id, v_q.id, v_user_ans, v_is_correct, v_pts
    );

    IF v_quiz.show_correct_answers THEN
      v_review := v_review || jsonb_build_object(
        'question_id', v_q.id,
        'is_correct', v_is_correct,
        'correct_answer', v_q.correct_answer,
        'explanation', v_q.explanation
      );
    END IF;
  END LOOP;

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

  -- Mark linked lesson complete if passed
  IF v_passed AND v_quiz.lesson_id IS NOT NULL AND v_quiz.course_id IS NOT NULL THEN
    PERFORM public.upsert_lesson_progress(v_quiz.course_id, v_quiz.lesson_id, 'completed', 100, 0);
  END IF;

  RETURN jsonb_build_object(
    'attempt', to_jsonb(v_attempt),
    'review', v_review
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(UUID, JSONB) TO authenticated;

-- 11. Admin RPC: Grade Short Answer & Recalculate Attempt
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
  v_earned NUMERIC;
  v_pending INTEGER;
  v_score NUMERIC := 0;
  v_passed BOOLEAN := false;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  UPDATE public.quiz_attempt_answers
  SET
    is_correct = p_is_correct,
    points_awarded = GREATEST(0, COALESCE(p_points_awarded, 0)),
    reviewer_notes = p_reviewer_notes,
    reviewed_by = auth.uid(),
    reviewed_at = now()
  WHERE attempt_id = p_attempt_id AND question_id = p_question_id;

  SELECT * INTO v_attempt FROM public.quiz_attempts WHERE id = p_attempt_id;
  SELECT * INTO v_quiz FROM public.quizzes WHERE id = v_attempt.quiz_id;

  SELECT COALESCE(SUM(points_awarded), 0),
         COUNT(*) FILTER (WHERE is_correct IS NULL)
  INTO v_earned, v_pending
  FROM public.quiz_attempt_answers
  WHERE attempt_id = p_attempt_id;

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
    -- Update student's lesson progress as completed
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

GRANT EXECUTE ON FUNCTION public.grade_quiz_answer(UUID, UUID, BOOLEAN, NUMERIC, TEXT) TO authenticated;
