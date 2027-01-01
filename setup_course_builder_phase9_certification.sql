-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 9: CERTIFICATION CONFIGURATION
-- Extends existing Phase 4 & Phase 8 certification infrastructure safely.
-- Reuses `certificate_templates`, `certificate_categories`, `certificates`,
-- `certificate_audit_logs`, `courses.certificate_available`,
-- `courses.require_project_approval`, `courses.completion_rules`, and
-- `courses.certificate_rules`.
-- ============================================================================

-- 1. Add missing course-level certification metadata columns to public.courses
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS certificate_template_id UUID REFERENCES public.certificate_templates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS certificate_category_id UUID REFERENCES public.certificate_categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS certificate_display_name TEXT,
  ADD COLUMN IF NOT EXISTS certificate_description TEXT;

COMMENT ON COLUMN public.courses.certificate_template_id IS 'Selected certificate_templates.id for this course (falls back to default template when null)';
COMMENT ON COLUMN public.courses.certificate_category_id IS 'Selected certificate_categories.id for this course (falls back to course-completion when null)';
COMMENT ON COLUMN public.courses.certificate_display_name IS 'Optional custom title printed on issued certificates (defaults to course title)';
COMMENT ON COLUMN public.courses.certificate_description IS 'Optional custom description printed on issued certificates';

-- 2. Extend recalculate_course_progress to enforce lesson, assessment, exercise & project rules
CREATE OR REPLACE FUNCTION public.recalculate_course_progress(p_user_id UUID, p_course_id UUID)
RETURNS public.student_enrollments AS $$
DECLARE
  v_course public.courses%ROWTYPE;
  v_enrollment public.student_enrollments%ROWTYPE;
  v_total_lessons INTEGER := 0;
  v_completed_lessons INTEGER := 0;
  v_required_quizzes INTEGER := 0;
  v_passed_quizzes INTEGER := 0;
  v_required_exercises INTEGER := 0;
  v_completed_exercises INTEGER := 0;
  v_mandatory_projects INTEGER := 0;
  v_approved_projects INTEGER := 0;
  v_projects_ok BOOLEAN := true;
  v_min_progress INTEGER := 100;
  v_min_score INTEGER := 0;
  v_require_required BOOLEAN := true;
  v_require_quizzes BOOLEAN := true;
  v_require_exercises BOOLEAN := false;
  v_require_projects BOOLEAN := false;
  v_cert_enabled BOOLEAN := true;
  v_cert_min_progress INTEGER := 100;
  v_percent INTEGER := 0;
  v_new_status TEXT;
  v_is_cert_eligible BOOLEAN := false;
BEGIN
  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RETURN v_enrollment;
  END IF;

  v_min_progress := GREATEST(1, COALESCE((v_course.completion_rules->>'min_progress_percent')::integer, 100));
  v_require_required := COALESCE((v_course.completion_rules->>'require_required_lessons')::boolean, true);
  v_require_quizzes := COALESCE(
    (v_course.completion_rules->>'require_quizzes_passed')::boolean,
    COALESCE((v_course.certificate_rules->>'require_all_assessments')::boolean, true)
  );
  v_require_exercises := COALESCE((v_course.completion_rules->>'require_exercises_completed')::boolean, false);
  v_require_projects := COALESCE(v_course.require_project_approval, false)
    OR COALESCE((v_course.completion_rules->>'require_projects_approved')::boolean, false)
    OR COALESCE((v_course.certificate_rules->>'require_project_approval')::boolean, false);

  v_cert_enabled := COALESCE(v_course.certificate_available, true)
    AND COALESCE((v_course.certificate_rules->>'enabled')::boolean, true);
  v_cert_min_progress := GREATEST(1, COALESCE((v_course.certificate_rules->>'min_progress_percent')::integer, v_min_progress));
  v_min_score := GREATEST(0, COALESCE((v_course.certificate_rules->>'min_score_percent')::integer, 0));

  -- Lessons progress
  SELECT COUNT(*), COUNT(*) FILTER (WHERE slp.status = 'completed')
  INTO v_total_lessons, v_completed_lessons
  FROM public.course_lessons cl
  JOIN public.course_modules cm ON cm.id = cl.module_id
  LEFT JOIN public.student_lesson_progress slp
    ON slp.lesson_id = cl.id AND slp.user_id = p_user_id
  WHERE cm.course_id = p_course_id
    AND cl.publication_status = 'published'
    AND (NOT v_require_required OR COALESCE(cl.is_required, true) = true);

  IF v_total_lessons > 0 THEN
    v_percent := LEAST(100, ROUND((v_completed_lessons::numeric / v_total_lessons::numeric) * 100)::integer);
  ELSE
    v_percent := 0;
  END IF;

  -- Quizzes passed & minimum score threshold
  IF v_require_quizzes THEN
    SELECT COUNT(DISTINCT cl.quiz_id)
    INTO v_required_quizzes
    FROM public.course_lessons cl
    JOIN public.course_modules cm ON cm.id = cl.module_id
    WHERE cm.course_id = p_course_id
      AND cl.publication_status = 'published'
      AND cl.quiz_id IS NOT NULL
      AND COALESCE(cl.is_required, true) = true;

    IF v_required_quizzes > 0 THEN
      SELECT COUNT(DISTINCT cl.quiz_id)
      INTO v_passed_quizzes
      FROM public.course_lessons cl
      JOIN public.course_modules cm ON cm.id = cl.module_id
      JOIN public.quiz_attempts qa
        ON qa.quiz_id = cl.quiz_id
        AND qa.user_id = p_user_id
        AND qa.passed = true
        AND COALESCE(qa.percentage, 0) >= v_min_score
      WHERE cm.course_id = p_course_id
        AND cl.publication_status = 'published'
        AND cl.quiz_id IS NOT NULL
        AND COALESCE(cl.is_required, true) = true;
    END IF;
  END IF;

  -- Practical exercises completed
  IF v_require_exercises THEN
    SELECT COUNT(DISTINCT cl.exercise_id)
    INTO v_required_exercises
    FROM public.course_lessons cl
    JOIN public.course_modules cm ON cm.id = cl.module_id
    WHERE cm.course_id = p_course_id
      AND cl.publication_status = 'published'
      AND cl.exercise_id IS NOT NULL
      AND COALESCE(cl.is_required, true) = true;

    IF v_required_exercises > 0 THEN
      SELECT COUNT(DISTINCT cl.exercise_id)
      INTO v_completed_exercises
      FROM public.course_lessons cl
      JOIN public.course_modules cm ON cm.id = cl.module_id
      JOIN public.student_lesson_progress slp
        ON slp.lesson_id = cl.id
        AND slp.user_id = p_user_id
        AND slp.status = 'completed'
      WHERE cm.course_id = p_course_id
        AND cl.publication_status = 'published'
        AND cl.exercise_id IS NOT NULL
        AND COALESCE(cl.is_required, true) = true;
    END IF;
  END IF;

  -- Mandatory / approved projects
  SELECT COUNT(*)
  INTO v_mandatory_projects
  FROM public.projects p
  WHERE p.course_id = p_course_id
    AND p.publication_status = 'published'
    AND (p.is_mandatory_for_certificate = true OR v_require_projects);

  IF v_mandatory_projects > 0 THEN
    SELECT COUNT(DISTINCT p.id)
    INTO v_approved_projects
    FROM public.projects p
    JOIN public.project_submissions ps ON ps.project_id = p.id AND ps.user_id = p_user_id
    WHERE p.course_id = p_course_id
      AND p.publication_status = 'published'
      AND (p.is_mandatory_for_certificate = true OR v_require_projects)
      AND ps.status = 'approved';

    v_projects_ok := (v_approved_projects >= v_mandatory_projects);
  END IF;

  IF v_percent >= v_min_progress
     AND v_total_lessons > 0
     AND (NOT v_require_quizzes OR v_passed_quizzes >= v_required_quizzes)
     AND (NOT v_require_exercises OR v_completed_exercises >= v_required_exercises)
     AND (NOT v_require_projects OR v_projects_ok) THEN
    v_new_status := 'completed';
  ELSIF v_completed_lessons > 0 THEN
    v_new_status := 'in_progress';
  ELSE
    v_new_status := 'enrolled';
  END IF;

  v_is_cert_eligible := v_cert_enabled
    AND v_percent >= v_cert_min_progress
    AND v_new_status = 'completed'
    AND v_projects_ok;

  PERFORM set_config('app.bypass_enrollment_guard', 'on', true);

  UPDATE public.student_enrollments
  SET
    progress_percent = v_percent,
    status = CASE WHEN status = 'cancelled' THEN 'cancelled' ELSE v_new_status END,
    completed_at = CASE WHEN v_new_status = 'completed' THEN COALESCE(completed_at, now()) ELSE NULL END,
    certificate_eligible = v_is_cert_eligible,
    certificate_eligible_at = CASE WHEN v_is_cert_eligible THEN COALESCE(certificate_eligible_at, now()) ELSE NULL END,
    last_accessed_at = now()
  WHERE user_id = p_user_id
    AND (course_id = p_course_id OR course_slug = v_course.slug)
  RETURNING * INTO v_enrollment;

  RETURN v_enrollment;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. Update issue_course_certificate to honor course template, category, display name, description & issuance mode
CREATE OR REPLACE FUNCTION public.issue_course_certificate(p_course_id UUID, p_target_user_id UUID DEFAULT NULL)
RETURNS public.certificates AS $$
DECLARE
  v_user_id UUID;
  v_is_admin BOOLEAN := public.is_admin_user();
  v_profile public.profiles%ROWTYPE;
  v_course public.courses%ROWTYPE;
  v_enrollment public.student_enrollments%ROWTYPE;
  v_template public.certificate_templates%ROWTYPE;
  v_existing public.certificates%ROWTYPE;
  v_cert_number TEXT;
  v_cat_id UUID;
  v_auto_issue BOOLEAN := true;
  v_cert_enabled BOOLEAN := false;
  v_cert_title TEXT;
  v_cert_desc TEXT;
  v_issued public.certificates%ROWTYPE;
BEGIN
  IF p_target_user_id IS NOT NULL AND v_is_admin THEN
    v_user_id := p_target_user_id;
  ELSE
    v_user_id := auth.uid();
  END IF;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  v_cert_enabled := FOUND
    AND COALESCE(v_course.certificate_available, false)
    AND COALESCE((v_course.certificate_rules->>'enabled')::boolean, true);

  IF NOT v_cert_enabled THEN
    RAISE EXCEPTION 'Certificates are not enabled for this course.';
  END IF;

  v_auto_issue := COALESCE((v_course.certificate_rules->>'auto_issue')::boolean, true);
  IF NOT v_auto_issue AND NOT v_is_admin THEN
    RAISE EXCEPTION 'This course requires administrator approval before certificate issuance.';
  END IF;

  SELECT * INTO v_existing
  FROM public.certificates
  WHERE user_id = v_user_id AND course_id = p_course_id AND status = 'valid'
  LIMIT 1;

  IF FOUND THEN
    RETURN v_existing;
  END IF;

  v_enrollment := public.recalculate_course_progress(v_user_id, p_course_id);
  IF v_enrollment.id IS NULL OR NOT v_enrollment.certificate_eligible THEN
    RAISE EXCEPTION 'Course completion & project requirements are not yet satisfied.';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_user_id;

  IF v_course.certificate_template_id IS NOT NULL THEN
    SELECT * INTO v_template FROM public.certificate_templates WHERE id = v_course.certificate_template_id LIMIT 1;
  END IF;
  IF v_template.id IS NULL THEN
    SELECT * INTO v_template FROM public.certificate_templates WHERE is_default = true LIMIT 1;
  END IF;

  v_cat_id := v_course.certificate_category_id;
  IF v_cat_id IS NULL THEN
    INSERT INTO public.certificate_categories (name, slug, description, active)
    VALUES ('Course Completion', 'course-completion', 'Verified course completion certificates', true)
    ON CONFLICT (slug) DO NOTHING;

    SELECT id INTO v_cat_id FROM public.certificate_categories WHERE slug = 'course-completion' LIMIT 1;
    IF v_cat_id IS NULL THEN
      SELECT id INTO v_cat_id FROM public.certificate_categories LIMIT 1;
    END IF;
  END IF;

  v_cert_number := 'LDA-CERT-' || to_char(now(), 'YYYY') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 8));
  v_cert_title := COALESCE(NULLIF(TRIM(v_course.certificate_display_name), ''), v_course.title);
  v_cert_desc := COALESCE(
    NULLIF(TRIM(v_course.certificate_description), ''),
    v_template.description,
    'has successfully completed all required coursework and assessments for'
  );

  INSERT INTO public.certificates (
    certificate_number,
    recipient_name,
    certificate_title,
    category_id,
    issued_date,
    completion_date,
    status,
    description,
    user_id,
    course_id,
    enrollment_id,
    template_id,
    issuer_name
  )
  VALUES (
    v_cert_number,
    COALESCE(NULLIF(TRIM(v_profile.full_name), ''), split_part(COALESCE(v_profile.email, 'Student'), '@', 1)),
    v_cert_title,
    v_cat_id,
    CURRENT_DATE,
    COALESCE(v_enrollment.completed_at::date, CURRENT_DATE),
    'valid',
    v_cert_desc,
    v_user_id,
    p_course_id,
    v_enrollment.id,
    v_template.id,
    COALESCE(v_template.issuer_name, 'LearnDepth Academy')
  )
  RETURNING * INTO v_issued;

  INSERT INTO public.certificate_audit_logs (certificate_id, action, reason, actor_id, actor_name)
  VALUES (
    v_issued.id,
    'issued',
    CASE WHEN v_is_admin AND NOT v_auto_issue THEN 'Admin-approved issuance upon course completion' ELSE 'Automated issuance upon course completion' END,
    auth.uid(),
    COALESCE(v_profile.full_name, 'System')
  );

  INSERT INTO public.user_notifications (user_id, title, message, link, type)
  VALUES (
    v_user_id,
    'Certificate Issued!',
    'Your certificate for ' || v_cert_title || ' (' || v_cert_number || ') is ready to view and download.',
    '/certificates/' || v_cert_number,
    'certificate'
  );

  RETURN v_issued;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.issue_course_certificate(UUID, UUID) TO authenticated;

NOTIFY pgrst, 'reload schema';
