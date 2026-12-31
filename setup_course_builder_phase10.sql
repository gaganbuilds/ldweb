-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 10
-- Course Analytics, Performance Indexes, Bulk Operations & Secure Reporting
-- Idempotent migration extending Phase 1-9 infrastructure.
-- ============================================================================

-- 1. Performance Indexes on Existing Tables
CREATE INDEX IF NOT EXISTS idx_enrollments_course_status_date
  ON public.student_enrollments(course_id, status, enrolled_at DESC);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_lesson_status
  ON public.student_lesson_progress(lesson_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz_user
  ON public.quiz_attempts(quiz_id, user_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_project_subs_project_status
  ON public.project_submissions(project_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_certificates_course_status
  ON public.certificates(course_id, status, issued_date DESC);

-- 2. Lightweight Bulk Administration Audit Log
CREATE TABLE IF NOT EXISTS public.course_admin_bulk_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('archive', 'unpublish', 'restore', 'set_category')),
  course_ids UUID[] NOT NULL DEFAULT '{}',
  affected_count INTEGER NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.course_admin_bulk_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage bulk logs" ON public.course_admin_bulk_logs;
CREATE POLICY "Admins manage bulk logs"
  ON public.course_admin_bulk_logs FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 3. Server-Side Course Analytics Overview RPC (Admin Only)
CREATE OR REPLACE FUNCTION public.get_course_analytics_overview(
  p_course_id UUID,
  p_start_at TIMESTAMPTZ DEFAULT NULL,
  p_end_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_course public.courses%ROWTYPE;
  v_total_enrollments INTEGER := 0;
  v_active_students INTEGER := 0;
  v_completed_students INTEGER := 0;
  v_in_progress_students INTEGER := 0;
  v_not_started_students INTEGER := 0;
  v_cancelled_enrollments INTEGER := 0;
  v_avg_progress NUMERIC := 0;
  v_completion_rate NUMERIC := 0;
  v_total_lessons INTEGER := 0;
  v_total_lesson_completions INTEGER := 0;
  v_quiz_attempts INTEGER := 0;
  v_quiz_unique_students INTEGER := 0;
  v_avg_quiz_score NUMERIC := NULL;
  v_quiz_pass_rate NUMERIC := NULL;
  v_ex_submissions INTEGER := 0;
  v_ex_unique_students INTEGER := 0;
  v_ex_passed INTEGER := 0;
  v_proj_submissions INTEGER := 0;
  v_proj_pending INTEGER := 0;
  v_proj_approved INTEGER := 0;
  v_proj_revision INTEGER := 0;
  v_proj_rejected INTEGER := 0;
  v_proj_avg_score NUMERIC := NULL;
  v_certs_issued INTEGER := 0;
  v_certs_revoked INTEGER := 0;
  v_certs_eligible_pending INTEGER := 0;
  v_enroll_trend JSONB := '[]'::jsonb;
  v_module_stats JSONB := '[]'::jsonb;
  v_lesson_stats JSONB := '[]'::jsonb;
  v_quiz_stats JSONB := '[]'::jsonb;
  v_project_stats JSONB := '[]'::jsonb;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only administrators may access course analytics.';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not found.';
  END IF;

  -- Enrollment metrics (excluding cancelled from completion denominator)
  SELECT
    COUNT(*) FILTER (WHERE COALESCE(status, 'enrolled') <> 'cancelled'),
    COUNT(*) FILTER (WHERE COALESCE(status, 'enrolled') = 'cancelled'),
    COUNT(*) FILTER (WHERE status = 'completed'),
    COUNT(*) FILTER (WHERE status = 'in_progress'),
    COUNT(*) FILTER (WHERE status = 'enrolled' AND COALESCE(progress_percent, 0) = 0),
    COUNT(*) FILTER (
      WHERE COALESCE(status, 'enrolled') <> 'cancelled'
        AND COALESCE(last_accessed_at, enrolled_at) >= COALESCE(p_start_at, now() - interval '30 days')
        AND COALESCE(last_accessed_at, enrolled_at) <= COALESCE(p_end_at, now())
    ),
    COALESCE(ROUND(AVG(progress_percent) FILTER (WHERE COALESCE(status, 'enrolled') <> 'cancelled'), 1), 0)
  INTO
    v_total_enrollments,
    v_cancelled_enrollments,
    v_completed_students,
    v_in_progress_students,
    v_not_started_students,
    v_active_students,
    v_avg_progress
  FROM public.student_enrollments se
  WHERE (se.course_id = p_course_id OR se.course_slug = v_course.slug)
    AND (p_start_at IS NULL OR se.enrolled_at >= p_start_at)
    AND (p_end_at IS NULL OR se.enrolled_at <= p_end_at);

  IF v_total_enrollments > 0 THEN
    v_completion_rate := ROUND((v_completed_students::numeric / v_total_enrollments::numeric) * 100, 1);
  END IF;

  -- Enrollment trend by day
  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.day), '[]'::jsonb)
  INTO v_enroll_trend
  FROM (
    SELECT
      to_char(date_trunc('day', se.enrolled_at), 'YYYY-MM-DD') AS day,
      COUNT(*) AS count
    FROM public.student_enrollments se
    WHERE (se.course_id = p_course_id OR se.course_slug = v_course.slug)
      AND COALESCE(se.status, 'enrolled') <> 'cancelled'
      AND (p_start_at IS NULL OR se.enrolled_at >= p_start_at)
      AND (p_end_at IS NULL OR se.enrolled_at <= p_end_at)
    GROUP BY date_trunc('day', se.enrolled_at)
  ) t;

  -- Lessons & completions
  SELECT COUNT(*) INTO v_total_lessons
  FROM public.course_lessons l
  JOIN public.course_modules m ON m.id = l.module_id
  WHERE m.course_id = p_course_id;

  SELECT COUNT(*) INTO v_total_lesson_completions
  FROM public.student_lesson_progress slp
  JOIN public.course_lessons l ON l.id = slp.lesson_id
  JOIN public.course_modules m ON m.id = l.module_id
  WHERE m.course_id = p_course_id
    AND slp.status = 'completed'
    AND (p_start_at IS NULL OR slp.updated_at >= p_start_at)
    AND (p_end_at IS NULL OR slp.updated_at <= p_end_at);

  -- Module-level progression
  SELECT COALESCE(jsonb_agg(row_to_json(ms) ORDER BY ms.display_order), '[]'::jsonb)
  INTO v_module_stats
  FROM (
    SELECT
      m.id,
      m.title,
      m.display_order,
      COUNT(DISTINCT l.id) AS lesson_count,
      COUNT(DISTINCT slp.user_id) FILTER (WHERE slp.status IN ('in_progress', 'completed')) AS students_accessed,
      COUNT(slp.id) FILTER (WHERE slp.status = 'completed') AS total_lesson_completions
    FROM public.course_modules m
    LEFT JOIN public.course_lessons l ON l.module_id = m.id
    LEFT JOIN public.student_lesson_progress slp
      ON slp.lesson_id = l.id
      AND (p_start_at IS NULL OR slp.updated_at >= p_start_at)
      AND (p_end_at IS NULL OR slp.updated_at <= p_end_at)
    WHERE m.course_id = p_course_id
    GROUP BY m.id, m.title, m.display_order
  ) ms;

  -- Lesson-level progression
  SELECT COALESCE(jsonb_agg(row_to_json(ls) ORDER BY ls.mod_order, ls.display_order), '[]'::jsonb)
  INTO v_lesson_stats
  FROM (
    SELECT
      l.id,
      l.title,
      l.lesson_type,
      m.id AS module_id,
      m.title AS module_title,
      m.display_order AS mod_order,
      l.display_order,
      COUNT(slp.id) FILTER (WHERE slp.status = 'completed') AS completions,
      COUNT(slp.id) FILTER (WHERE slp.status IN ('in_progress', 'completed')) AS started,
      MAX(slp.updated_at) AS last_activity
    FROM public.course_lessons l
    JOIN public.course_modules m ON m.id = l.module_id
    LEFT JOIN public.student_lesson_progress slp
      ON slp.lesson_id = l.id
      AND (p_start_at IS NULL OR slp.updated_at >= p_start_at)
      AND (p_end_at IS NULL OR slp.updated_at <= p_end_at)
    WHERE m.course_id = p_course_id
    GROUP BY l.id, l.title, l.lesson_type, m.id, m.title, m.display_order, l.display_order
  ) ls;

  -- Quiz & Assessment metrics
  SELECT
    COUNT(*),
    COUNT(DISTINCT qa.user_id),
    ROUND(AVG(qa.score_percent), 1),
    CASE WHEN COUNT(*) > 0 THEN ROUND((COUNT(*) FILTER (WHERE qa.passed = true)::numeric / COUNT(*)::numeric) * 100, 1) ELSE NULL END
  INTO v_quiz_attempts, v_quiz_unique_students, v_avg_quiz_score, v_quiz_pass_rate
  FROM public.quiz_attempts qa
  JOIN public.quizzes q ON q.id = qa.quiz_id
  WHERE q.course_id = p_course_id
    AND (p_start_at IS NULL OR qa.submitted_at >= p_start_at)
    AND (p_end_at IS NULL OR qa.submitted_at <= p_end_at);

  SELECT COALESCE(jsonb_agg(row_to_json(qs)), '[]'::jsonb)
  INTO v_quiz_stats
  FROM (
    SELECT
      q.id,
      q.title,
      q.passing_score,
      COUNT(qa.id) AS attempts,
      COUNT(DISTINCT qa.user_id) AS unique_students,
      ROUND(AVG(qa.score_percent), 1) AS avg_score,
      CASE WHEN COUNT(qa.id) > 0 THEN ROUND((COUNT(qa.id) FILTER (WHERE qa.passed = true)::numeric / COUNT(qa.id)::numeric) * 100, 1) ELSE NULL END AS pass_rate
    FROM public.quizzes q
    LEFT JOIN public.quiz_attempts qa
      ON qa.quiz_id = q.id
      AND (p_start_at IS NULL OR qa.submitted_at >= p_start_at)
      AND (p_end_at IS NULL OR qa.submitted_at <= p_end_at)
    WHERE q.course_id = p_course_id
    GROUP BY q.id, q.title, q.passing_score
  ) qs;

  -- Practical Exercise metrics
  SELECT
    COUNT(*),
    COUNT(DISTINCT es.user_id),
    COUNT(*) FILTER (WHERE es.execution_status = 'passed' OR es.evaluation_status = 'approved')
  INTO v_ex_submissions, v_ex_unique_students, v_ex_passed
  FROM public.exercise_submissions es
  JOIN public.practical_exercises pe ON pe.id = es.exercise_id
  WHERE pe.course_id = p_course_id
    AND (p_start_at IS NULL OR es.created_at >= p_start_at)
    AND (p_end_at IS NULL OR es.created_at <= p_end_at);

  -- Project metrics
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE ps.status IN ('submitted', 'under_review')),
    COUNT(*) FILTER (WHERE ps.status = 'approved'),
    COUNT(*) FILTER (WHERE ps.status = 'needs_revision'),
    COUNT(*) FILTER (WHERE ps.status = 'rejected'),
    ROUND(AVG(ps.overall_score) FILTER (WHERE ps.overall_score IS NOT NULL), 1)
  INTO
    v_proj_submissions,
    v_proj_pending,
    v_proj_approved,
    v_proj_revision,
    v_proj_rejected,
    v_proj_avg_score
  FROM public.project_submissions ps
  JOIN public.projects p ON p.id = ps.project_id
  WHERE p.course_id = p_course_id
    AND (p_start_at IS NULL OR ps.created_at >= p_start_at)
    AND (p_end_at IS NULL OR ps.created_at <= p_end_at);

  SELECT COALESCE(jsonb_agg(row_to_json(ps_row)), '[]'::jsonb)
  INTO v_project_stats
  FROM (
    SELECT
      p.id,
      p.title,
      COUNT(ps.id) AS total_submissions,
      COUNT(ps.id) FILTER (WHERE ps.status = 'approved') AS approved,
      COUNT(ps.id) FILTER (WHERE ps.status = 'needs_revision') AS revision_requested,
      COUNT(ps.id) FILTER (WHERE ps.status IN ('submitted', 'under_review')) AS pending,
      ROUND(AVG(ps.overall_score) FILTER (WHERE ps.overall_score IS NOT NULL), 1) AS avg_score
    FROM public.projects p
    LEFT JOIN public.project_submissions ps
      ON ps.project_id = p.id
      AND (p_start_at IS NULL OR ps.created_at >= p_start_at)
      AND (p_end_at IS NULL OR ps.created_at <= p_end_at)
    WHERE p.course_id = p_course_id
    GROUP BY p.id, p.title
  ) ps_row;

  -- Certificate metrics
  SELECT
    COUNT(*) FILTER (WHERE c.status = 'valid'),
    COUNT(*) FILTER (WHERE c.status = 'revoked')
  INTO v_certs_issued, v_certs_revoked
  FROM public.certificates c
  WHERE c.course_id = p_course_id
    AND (p_start_at IS NULL OR c.issued_date >= p_start_at::date)
    AND (p_end_at IS NULL OR c.issued_date <= p_end_at::date);

  SELECT COUNT(*) INTO v_certs_eligible_pending
  FROM public.student_enrollments se
  WHERE (se.course_id = p_course_id OR se.course_slug = v_course.slug)
    AND se.certificate_eligible = true
    AND NOT EXISTS (
      SELECT 1 FROM public.certificates c
      WHERE c.user_id = se.user_id AND c.course_id = p_course_id AND c.status = 'valid'
    );

  RETURN jsonb_build_object(
    'course', jsonb_build_object('id', v_course.id, 'title', v_course.title, 'slug', v_course.slug, 'publication_status', v_course.publication_status),
    'overview', jsonb_build_object(
      'total_enrollments', v_total_enrollments,
      'cancelled_enrollments', v_cancelled_enrollments,
      'active_students', v_active_students,
      'completed_students', v_completed_students,
      'in_progress_students', v_in_progress_students,
      'not_started_students', v_not_started_students,
      'completion_rate', v_completion_rate,
      'avg_progress', v_avg_progress,
      'total_lessons', v_total_lessons,
      'total_lesson_completions', v_total_lesson_completions,
      'quiz_attempts', v_quiz_attempts,
      'quiz_unique_students', v_quiz_unique_students,
      'avg_quiz_score', v_avg_quiz_score,
      'quiz_pass_rate', v_quiz_pass_rate,
      'exercise_submissions', v_ex_submissions,
      'exercise_unique_students', v_ex_unique_students,
      'exercise_passed', v_ex_passed,
      'project_submissions', v_proj_submissions,
      'project_pending', v_proj_pending,
      'project_approved', v_proj_approved,
      'project_revision', v_proj_revision,
      'project_rejected', v_proj_rejected,
      'project_avg_score', v_proj_avg_score,
      'certificates_issued', v_certs_issued,
      'certificates_revoked', v_certs_revoked,
      'certificates_eligible_pending', v_certs_eligible_pending
    ),
    'enrollment_trend', v_enroll_trend,
    'modules', v_module_stats,
    'lessons', v_lesson_stats,
    'quizzes', v_quiz_stats,
    'projects', v_project_stats
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_course_analytics_overview(UUID, TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;

-- 4. Paginated Student-Level Course Analytics RPC (Admin Only)
CREATE OR REPLACE FUNCTION public.get_course_student_analytics(
  p_course_id UUID,
  p_search TEXT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_page INTEGER DEFAULT 1,
  p_page_size INTEGER DEFAULT 20
)
RETURNS JSONB AS $$
DECLARE
  v_course public.courses%ROWTYPE;
  v_offset INTEGER := GREATEST(0, (COALESCE(p_page, 1) - 1) * COALESCE(p_page_size, 20));
  v_limit INTEGER := LEAST(100, GREATEST(1, COALESCE(p_page_size, 20)));
  v_total INTEGER := 0;
  v_rows JSONB := '[]'::jsonb;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only administrators may inspect student-level analytics.';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('total', 0, 'rows', '[]'::jsonb);
  END IF;

  SELECT COUNT(*) INTO v_total
  FROM public.student_enrollments se
  LEFT JOIN public.profiles pr ON pr.id = se.user_id
  WHERE (se.course_id = p_course_id OR se.course_slug = v_course.slug)
    AND (NULLIF(trim(COALESCE(p_status, '')), '') IS NULL OR se.status = p_status)
    AND (
      NULLIF(trim(COALESCE(p_search, '')), '') IS NULL
      OR COALESCE(pr.name, '') ILIKE '%' || trim(p_search) || '%'
      OR COALESCE(pr.email, '') ILIKE '%' || trim(p_search) || '%'
    );

  SELECT COALESCE(jsonb_agg(row_to_json(r)), '[]'::jsonb)
  INTO v_rows
  FROM (
    SELECT
      se.user_id,
      COALESCE(pr.name, 'Student') AS student_name,
      pr.email AS student_email,
      se.enrolled_at,
      se.status,
      se.progress_percent,
      se.completed_at,
      se.certificate_eligible,
      COALESCE(se.last_accessed_at, se.enrolled_at) AS last_activity,
      (
        SELECT COUNT(*)
        FROM public.student_lesson_progress slp
        JOIN public.course_lessons l ON l.id = slp.lesson_id
        JOIN public.course_modules m ON m.id = l.module_id
        WHERE m.course_id = p_course_id AND slp.user_id = se.user_id AND slp.status = 'completed'
      ) AS completed_lessons,
      (
        SELECT ROUND(AVG(qa.score_percent), 1)
        FROM public.quiz_attempts qa
        JOIN public.quizzes q ON q.id = qa.quiz_id
        WHERE q.course_id = p_course_id AND qa.user_id = se.user_id
      ) AS avg_quiz_score,
      (
        SELECT COUNT(*)
        FROM public.exercise_submissions es
        JOIN public.practical_exercises pe ON pe.id = es.exercise_id
        WHERE pe.course_id = p_course_id AND es.user_id = se.user_id AND (es.execution_status = 'passed' OR es.evaluation_status = 'approved')
      ) AS passed_exercises,
      (
        SELECT ps.status
        FROM public.project_submissions ps
        JOIN public.projects p ON p.id = ps.project_id
        WHERE p.course_id = p_course_id AND ps.user_id = se.user_id
        ORDER BY ps.created_at DESC
        LIMIT 1
      ) AS latest_project_status,
      (
        SELECT c.status
        FROM public.certificates c
        WHERE c.course_id = p_course_id AND c.user_id = se.user_id
        ORDER BY c.issued_date DESC
        LIMIT 1
      ) AS certificate_status
    FROM public.student_enrollments se
    LEFT JOIN public.profiles pr ON pr.id = se.user_id
    WHERE (se.course_id = p_course_id OR se.course_slug = v_course.slug)
      AND (NULLIF(trim(COALESCE(p_status, '')), '') IS NULL OR se.status = p_status)
      AND (
        NULLIF(trim(COALESCE(p_search, '')), '') IS NULL
        OR COALESCE(pr.name, '') ILIKE '%' || trim(p_search) || '%'
        OR COALESCE(pr.email, '') ILIKE '%' || trim(p_search) || '%'
      )
    ORDER BY COALESCE(se.last_accessed_at, se.enrolled_at) DESC
    LIMIT v_limit OFFSET v_offset
  ) r;

  RETURN jsonb_build_object(
    'total', v_total,
    'page', COALESCE(p_page, 1),
    'page_size', v_limit,
    'rows', v_rows
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_course_student_analytics(UUID, TEXT, TEXT, INTEGER, INTEGER) TO authenticated;

-- 5. Course Performance Comparison RPC (Admin Only)
CREATE OR REPLACE FUNCTION public.get_courses_comparison_analytics(
  p_course_ids UUID[] DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_rows JSONB := '[]'::jsonb;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only administrators may compare course analytics.';
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(c_row)), '[]'::jsonb)
  INTO v_rows
  FROM (
    SELECT
      c.id,
      c.title,
      c.slug,
      c.difficulty_level,
      c.publication_status,
      cat.name AS category_name,
      COUNT(DISTINCT se.id) FILTER (WHERE COALESCE(se.status, 'enrolled') <> 'cancelled') AS enrollments,
      COUNT(DISTINCT se.id) FILTER (WHERE se.status = 'completed') AS completions,
      COALESCE(ROUND(AVG(se.progress_percent) FILTER (WHERE COALESCE(se.status, 'enrolled') <> 'cancelled'), 1), 0) AS avg_progress,
      (
        SELECT ROUND(AVG(qa.score_percent), 1)
        FROM public.quiz_attempts qa
        JOIN public.quizzes q ON q.id = qa.quiz_id
        WHERE q.course_id = c.id
      ) AS avg_quiz_score,
      (
        SELECT COUNT(*) FROM public.certificates cert
        WHERE cert.course_id = c.id AND cert.status = 'valid'
      ) AS certificates_issued
    FROM public.courses c
    LEFT JOIN public.course_categories cat ON cat.id = c.category_id
    LEFT JOIN public.student_enrollments se ON (se.course_id = c.id OR se.course_slug = c.slug)
    WHERE p_course_ids IS NULL OR cardinality(p_course_ids) = 0 OR c.id = ANY(p_course_ids)
    GROUP BY c.id, c.title, c.slug, c.difficulty_level, c.publication_status, cat.name
    ORDER BY enrollments DESC, c.updated_at DESC
    LIMIT 25
  ) c_row;

  RETURN v_rows;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_courses_comparison_analytics(UUID[]) TO authenticated;

-- 6. Safe Bulk Course Administration RPC (Admin Only, Never Deletes Student Data)
CREATE OR REPLACE FUNCTION public.bulk_update_courses_safe(
  p_course_ids UUID[],
  p_action TEXT,
  p_category_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_affected INTEGER := 0;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only administrators may perform bulk course operations.';
  END IF;

  IF p_course_ids IS NULL OR cardinality(p_course_ids) = 0 THEN
    RETURN jsonb_build_object('affected', 0);
  END IF;

  IF p_action = 'archive' THEN
    UPDATE public.courses
    SET publication_status = 'archived', archived_at = now(), updated_by = auth.uid(), updated_at = now()
    WHERE id = ANY(p_course_ids);
    GET DIAGNOSTICS v_affected = ROW_COUNT;

  ELSIF p_action = 'unpublish' THEN
    UPDATE public.courses
    SET publication_status = 'unpublished', updated_by = auth.uid(), updated_at = now()
    WHERE id = ANY(p_course_ids);
    GET DIAGNOSTICS v_affected = ROW_COUNT;

  ELSIF p_action = 'restore' THEN
    UPDATE public.courses
    SET publication_status = 'draft', archived_at = NULL, updated_by = auth.uid(), updated_at = now()
    WHERE id = ANY(p_course_ids);
    GET DIAGNOSTICS v_affected = ROW_COUNT;

  ELSIF p_action = 'set_category' THEN
    IF p_category_id IS NULL THEN
      RAISE EXCEPTION 'Category ID is required for bulk category assignment.';
    END IF;
    UPDATE public.courses
    SET category_id = p_category_id, updated_by = auth.uid(), updated_at = now()
    WHERE id = ANY(p_course_ids);
    GET DIAGNOSTICS v_affected = ROW_COUNT;

  ELSE
    RAISE EXCEPTION 'Unsupported bulk action: %', p_action;
  END IF;

  INSERT INTO public.course_admin_bulk_logs (admin_id, action, course_ids, affected_count, metadata)
  VALUES (auth.uid(), p_action, p_course_ids, v_affected, jsonb_build_object('category_id', p_category_id));

  RETURN jsonb_build_object('affected', v_affected, 'action', p_action);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.bulk_update_courses_safe(UUID[], TEXT, UUID) TO authenticated;
