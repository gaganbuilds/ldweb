-- ============================================================================
-- PHASE 4: LEARNDEPTH ACADEMY — CERTIFICATION & PRACTICAL PROJECT EVALUATION
-- Safe, idempotent migration extending existing certificates, courses, and LMS tables.
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Extend existing public.certificates table (non-destructive)
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES public.student_enrollments(id) ON DELETE SET NULL;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS template_id UUID;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS pdf_storage_path TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS pdf_url TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS completion_date DATE;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS issuer_name TEXT DEFAULT 'LearnDepth Academy';
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS revoked_reason TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS revoked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_certificates_user_id ON public.certificates (user_id);
CREATE INDEX IF NOT EXISTS idx_certificates_course_id ON public.certificates (course_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_certificates_unique_valid_user_course
  ON public.certificates (user_id, course_id)
  WHERE user_id IS NOT NULL AND course_id IS NOT NULL AND status = 'valid';

-- Ensure RLS allows students to read their own certificates & admins to manage all
DROP POLICY IF EXISTS "Students read own certificates" ON public.certificates;
CREATE POLICY "Students read own certificates"
  ON public.certificates
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin_user());

DROP POLICY IF EXISTS "Admins manage all certificates" ON public.certificates;
CREATE POLICY "Admins manage all certificates"
  ON public.certificates
  FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- Public Verification RPC (returns ONLY safe public fields, never emails/phones/private IDs)
CREATE OR REPLACE FUNCTION public.verify_certificate_public(p_certificate_number TEXT)
RETURNS TABLE (
  certificate_number TEXT,
  recipient_name TEXT,
  certificate_title TEXT,
  issued_date DATE,
  completion_date DATE,
  status TEXT,
  revoked_reason TEXT,
  issuer_name TEXT,
  course_title TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.certificate_number,
    c.recipient_name,
    c.certificate_title,
    c.issued_date,
    c.completion_date,
    c.status,
    CASE WHEN c.status = 'revoked' THEN c.revoked_reason ELSE NULL END,
    COALESCE(c.issuer_name, 'LearnDepth Academy'),
    co.title
  FROM public.certificates c
  LEFT JOIN public.courses co ON co.id = c.course_id
  WHERE UPPER(TRIM(c.certificate_number)) = UPPER(TRIM(p_certificate_number))
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.verify_certificate_public(TEXT) TO anon, authenticated;

-- 2. Certificate Templates & Audit Logs
CREATE TABLE IF NOT EXISTS public.certificate_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  heading TEXT NOT NULL DEFAULT 'Certificate of Completion',
  description TEXT NOT NULL DEFAULT 'has successfully completed the structured learning program in',
  issuer_name TEXT NOT NULL DEFAULT 'LearnDepth Academy',
  issuer_designation TEXT NOT NULL DEFAULT 'Director of Learning',
  signature_url TEXT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.certificate_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users read certificate templates" ON public.certificate_templates;
CREATE POLICY "Authenticated users read certificate templates"
  ON public.certificate_templates FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage certificate templates" ON public.certificate_templates;
CREATE POLICY "Admins manage certificate templates"
  ON public.certificate_templates FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

INSERT INTO public.certificate_templates (name, heading, description, issuer_name, issuer_designation, is_default)
SELECT
  'LearnDepth Standard Completion',
  'Certificate of Completion',
  'has successfully fulfilled all curriculum and assessment requirements for',
  'LearnDepth Academy',
  'Authorized Signatory · LearnDepth Academy',
  true
WHERE NOT EXISTS (SELECT 1 FROM public.certificate_templates WHERE is_default = true);

CREATE TABLE IF NOT EXISTS public.certificate_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id UUID NOT NULL REFERENCES public.certificates(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('issued', 'reissued', 'revoked')),
  reason TEXT,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.certificate_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read certificate audit logs" ON public.certificate_audit_logs;
CREATE POLICY "Admins read certificate audit logs"
  ON public.certificate_audit_logs FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- 3. Extend courses with project requirement flag
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS require_project_approval BOOLEAN NOT NULL DEFAULT false;

-- 4. Practical Projects, Rubrics & Submissions
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  module_id UUID REFERENCES public.course_modules(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES public.course_lessons(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  short_description TEXT NOT NULL DEFAULT '',
  problem_statement TEXT NOT NULL DEFAULT '',
  learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills_evaluated JSONB NOT NULL DEFAULT '[]'::jsonb,
  technologies_required JSONB NOT NULL DEFAULT '[]'::jsonb,
  difficulty_level TEXT NOT NULL DEFAULT 'Beginner' CHECK (difficulty_level IN ('Beginner', 'Intermediate', 'Advanced')),
  project_type TEXT NOT NULL DEFAULT 'guided' CHECK (
    project_type IN ('guided', 'independent', 'capstone', 'coding_assignment', 'case_study', 'research')
  ),
  instructions TEXT DEFAULT '',
  requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  submission_config JSONB NOT NULL DEFAULT '{"require_github": false, "require_demo": false, "require_file": false, "require_explanation": true}'::jsonb,
  reference_url TEXT,
  estimated_hours TEXT,
  deadline TIMESTAMPTZ,
  is_mandatory_for_certificate BOOLEAN NOT NULL DEFAULT false,
  publication_status TEXT NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft', 'published', 'archived')),
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_course ON public.projects (course_id);
CREATE INDEX IF NOT EXISTS idx_projects_slug ON public.projects (slug);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read published projects for accessible courses" ON public.projects;
CREATE POLICY "Students read published projects for accessible courses"
  ON public.projects FOR SELECT TO authenticated
  USING (
    public.is_admin_user()
    OR (publication_status = 'published' AND (course_id IS NULL OR public.can_access_course(course_id)))
  );

DROP POLICY IF EXISTS "Admins manage projects" ON public.projects;
CREATE POLICY "Admins manage projects"
  ON public.projects FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

CREATE TABLE IF NOT EXISTS public.project_rubric_criteria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  criterion_name TEXT NOT NULL,
  description TEXT DEFAULT '',
  max_score INTEGER NOT NULL DEFAULT 20 CHECK (max_score > 0),
  display_order INTEGER NOT NULL DEFAULT 1
);

ALTER TABLE public.project_rubric_criteria ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users read rubric criteria" ON public.project_rubric_criteria;
CREATE POLICY "Authenticated users read rubric criteria"
  ON public.project_rubric_criteria FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage rubric criteria" ON public.project_rubric_criteria;
CREATE POLICY "Admins manage rubric criteria"
  ON public.project_rubric_criteria FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

CREATE TABLE IF NOT EXISTS public.project_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  version INTEGER NOT NULL DEFAULT 1,
  github_url TEXT,
  demo_url TEXT,
  project_description TEXT DEFAULT '',
  implementation_explanation TEXT DEFAULT '',
  challenges_faced TEXT DEFAULT '',
  additional_comments TEXT DEFAULT '',
  file_paths JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'submitted', 'under_review', 'needs_revision', 'approved', 'rejected')
  ),
  overall_score NUMERIC(6, 2),
  max_possible_score NUMERIC(6, 2),
  student_feedback TEXT,
  private_reviewer_notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, user_id)
);

-- Prevent students from forging evaluation grades or approving their own submissions
CREATE OR REPLACE FUNCTION public.protect_project_submission_eval_fields()
RETURNS trigger AS $$
BEGIN
  IF current_setting('app.bypass_submission_guard', true) = 'on' OR public.is_admin_user() THEN
    RETURN NEW;
  END IF;

  IF NEW.status NOT IN ('draft', 'submitted') THEN
    RAISE EXCEPTION 'Students can only save drafts or submit projects.';
  END IF;

  NEW.overall_score := OLD.overall_score;
  NEW.max_possible_score := OLD.max_possible_score;
  NEW.student_feedback := OLD.student_feedback;
  NEW.private_reviewer_notes := OLD.private_reviewer_notes;
  NEW.reviewed_by := OLD.reviewed_by;
  NEW.reviewed_at := OLD.reviewed_at;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_project_submissions_protect ON public.project_submissions;
CREATE TRIGGER on_project_submissions_protect
  BEFORE UPDATE ON public.project_submissions
  FOR EACH ROW EXECUTE FUNCTION public.protect_project_submission_eval_fields();

ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students manage own project submissions" ON public.project_submissions;
CREATE POLICY "Students manage own project submissions"
  ON public.project_submissions FOR ALL TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user())
  WITH CHECK (auth.uid() = user_id OR public.is_admin_user());

CREATE TABLE IF NOT EXISTS public.project_evaluation_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.project_submissions(id) ON DELETE CASCADE,
  criterion_id UUID REFERENCES public.project_rubric_criteria(id) ON DELETE SET NULL,
  criterion_name TEXT NOT NULL,
  max_score INTEGER NOT NULL,
  awarded_score NUMERIC(6, 2) NOT NULL DEFAULT 0,
  comments TEXT DEFAULT ''
);

ALTER TABLE public.project_evaluation_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own evaluation scores" ON public.project_evaluation_scores;
CREATE POLICY "Students read own evaluation scores"
  ON public.project_evaluation_scores FOR SELECT TO authenticated
  USING (
    public.is_admin_user()
    OR EXISTS (
      SELECT 1 FROM public.project_submissions ps
      WHERE ps.id = project_evaluation_scores.submission_id AND ps.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Admins manage evaluation scores" ON public.project_evaluation_scores;
CREATE POLICY "Admins manage evaluation scores"
  ON public.project_evaluation_scores FOR ALL TO authenticated
  USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

CREATE TABLE IF NOT EXISTS public.project_submission_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.project_submissions(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  status TEXT NOT NULL,
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  feedback TEXT,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.project_submission_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own submission history" ON public.project_submission_history;
CREATE POLICY "Students read own submission history"
  ON public.project_submission_history FOR SELECT TO authenticated
  USING (
    public.is_admin_user()
    OR EXISTS (
      SELECT 1 FROM public.project_submissions ps
      WHERE ps.id = project_submission_history.submission_id AND ps.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Students & admins insert submission history" ON public.project_submission_history;
CREATE POLICY "Students & admins insert submission history"
  ON public.project_submission_history FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin_user()
    OR EXISTS (
      SELECT 1 FROM public.project_submissions ps
      WHERE ps.id = project_submission_history.submission_id AND ps.user_id = auth.uid()
    )
  );

-- 5. Student In-App Notifications
CREATE TABLE IF NOT EXISTS public.user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  type TEXT NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_notifications_user ON public.user_notifications (user_id, created_at DESC);

ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own notifications" ON public.user_notifications;
CREATE POLICY "Users manage own notifications"
  ON public.user_notifications FOR ALL TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user())
  WITH CHECK (auth.uid() = user_id OR public.is_admin_user());

-- 6. Extend Phase 3 recalculate_course_progress to include mandatory projects
CREATE OR REPLACE FUNCTION public.recalculate_course_progress(p_user_id UUID, p_course_id UUID)
RETURNS public.student_enrollments AS $$
DECLARE
  v_total INTEGER := 0;
  v_completed INTEGER := 0;
  v_percent INTEGER := 0;
  v_next_status TEXT;
  v_mandatory_projects INTEGER := 0;
  v_approved_projects INTEGER := 0;
  v_projects_ok BOOLEAN := true;
  v_eligible BOOLEAN := false;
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

  SELECT COUNT(*) INTO v_mandatory_projects
  FROM public.projects p
  WHERE p.course_id = p_course_id
    AND p.publication_status = 'published'
    AND p.is_mandatory_for_certificate = true;

  IF v_mandatory_projects > 0 THEN
    SELECT COUNT(*) INTO v_approved_projects
    FROM public.projects p
    JOIN public.project_submissions ps ON ps.project_id = p.id AND ps.user_id = p_user_id
    WHERE p.course_id = p_course_id
      AND p.publication_status = 'published'
      AND p.is_mandatory_for_certificate = true
      AND ps.status = 'approved';

    v_projects_ok := (v_approved_projects >= v_mandatory_projects);
  END IF;

  IF v_total > 0 AND v_completed >= v_total THEN
    v_next_status := 'completed';
  ELSIF v_completed > 0 THEN
    v_next_status := 'in_progress';
  ELSE
    v_next_status := 'enrolled';
  END IF;

  v_eligible := (v_next_status = 'completed' AND v_projects_ok);

  PERFORM set_config('app.bypass_enrollment_guard', 'on', true);

  UPDATE public.student_enrollments
  SET
    progress_percent = v_percent,
    status = CASE WHEN status = 'cancelled' THEN 'cancelled' ELSE v_next_status END,
    completed_at = CASE WHEN v_next_status = 'completed' THEN COALESCE(completed_at, now()) ELSE NULL END,
    certificate_eligible = v_eligible,
    certificate_eligible_at = CASE WHEN v_eligible THEN COALESCE(certificate_eligible_at, now()) ELSE NULL END,
    last_accessed_at = now()
  WHERE user_id = p_user_id AND course_id = p_course_id
  RETURNING * INTO v_enrollment;

  RETURN v_enrollment;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 7. Server-Side Certificate Issuance & Revocation RPCs
CREATE OR REPLACE FUNCTION public.issue_course_certificate(p_course_id UUID, p_target_user_id UUID DEFAULT NULL)
RETURNS public.certificates AS $$
DECLARE
  v_user_id UUID;
  v_profile public.profiles%ROWTYPE;
  v_course public.courses%ROWTYPE;
  v_enrollment public.student_enrollments%ROWTYPE;
  v_template public.certificate_templates%ROWTYPE;
  v_existing public.certificates%ROWTYPE;
  v_cert_number TEXT;
  v_cat_id UUID;
  v_issued public.certificates%ROWTYPE;
BEGIN
  IF p_target_user_id IS NOT NULL AND public.is_admin_user() THEN
    v_user_id := p_target_user_id;
  ELSE
    v_user_id := auth.uid();
  END IF;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND OR NOT v_course.certificate_available THEN
    RAISE EXCEPTION 'Certificates are not enabled for this course.';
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
  SELECT * INTO v_template FROM public.certificate_templates WHERE is_default = true LIMIT 1;

  INSERT INTO public.certificate_categories (name, slug, description, active)
  VALUES ('Course Completion', 'course-completion', 'Verified course completion certificates', true)
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_cat_id FROM public.certificate_categories WHERE slug = 'course-completion' LIMIT 1;
  IF v_cat_id IS NULL THEN
    SELECT id INTO v_cat_id FROM public.certificate_categories LIMIT 1;
  END IF;

  v_cert_number := 'LDA-CERT-' || to_char(now(), 'YYYY') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 8));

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
    v_course.title,
    v_cat_id,
    CURRENT_DATE,
    COALESCE(v_enrollment.completed_at::date, CURRENT_DATE),
    'valid',
    COALESCE(v_template.description, 'has successfully completed all required coursework and assessments for'),
    v_user_id,
    p_course_id,
    v_enrollment.id,
    v_template.id,
    COALESCE(v_template.issuer_name, 'LearnDepth Academy')
  )
  RETURNING * INTO v_issued;

  INSERT INTO public.certificate_audit_logs (certificate_id, action, reason, actor_id, actor_name)
  VALUES (v_issued.id, 'issued', 'Automated issuance upon course completion', auth.uid(), COALESCE(v_profile.full_name, 'System'));

  INSERT INTO public.user_notifications (user_id, title, message, link, type)
  VALUES (
    v_user_id,
    'Certificate Issued!',
    'Your certificate for ' || v_course.title || ' (' || v_cert_number || ') is ready to view and download.',
    '/certificates/' || v_cert_number,
    'certificate'
  );

  RETURN v_issued;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.issue_course_certificate(UUID, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.revoke_certificate_admin(p_certificate_id UUID, p_reason TEXT)
RETURNS public.certificates AS $$
DECLARE
  v_cert public.certificates%ROWTYPE;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Admin privileges required.';
  END IF;

  IF p_reason IS NULL OR TRIM(p_reason) = '' THEN
    RAISE EXCEPTION 'A revocation reason is required.';
  END IF;

  UPDATE public.certificates
  SET
    status = 'revoked',
    revoked_reason = TRIM(p_reason),
    revoked_by = auth.uid(),
    revoked_at = now()
  WHERE id = p_certificate_id
  RETURNING * INTO v_cert;

  INSERT INTO public.certificate_audit_logs (certificate_id, action, reason, actor_id)
  VALUES (p_certificate_id, 'revoked', TRIM(p_reason), auth.uid());

  RETURN v_cert;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.revoke_certificate_admin(UUID, TEXT) TO authenticated;

-- 8. Server-Side Project Evaluation RPC
CREATE OR REPLACE FUNCTION public.evaluate_project_submission(
  p_submission_id UUID,
  p_decision TEXT,
  p_scores JSONB,
  p_student_feedback TEXT DEFAULT '',
  p_private_notes TEXT DEFAULT ''
)
RETURNS public.project_submissions AS $$
DECLARE
  v_sub public.project_submissions%ROWTYPE;
  v_proj public.projects%ROWTYPE;
  v_total_earned NUMERIC := 0;
  v_total_max NUMERIC := 0;
  v_item JSONB;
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
      v_total_earned := v_total_earned + COALESCE((v_item->>'awarded_score')::numeric, 0);
      v_total_max := v_total_max + COALESCE((v_item->>'max_score')::numeric, 0);

      INSERT INTO public.project_evaluation_scores (
        submission_id, criterion_id, criterion_name, max_score, awarded_score, comments
      )
      VALUES (
        p_submission_id,
        NULLIF(v_item->>'criterion_id', '')::uuid,
        COALESCE(v_item->>'criterion_name', 'Criterion'),
        COALESCE((v_item->>'max_score')::integer, 20),
        COALESCE((v_item->>'awarded_score')::numeric, 0),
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
    jsonb_build_object('overall_score', v_sub.overall_score, 'max_possible_score', v_sub.max_possible_score),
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

GRANT EXECUTE ON FUNCTION public.evaluate_project_submission(UUID, TEXT, JSONB, TEXT, TEXT) TO authenticated;

-- 9. Storage Buckets for Certificate PDFs & Private Project Submissions
INSERT INTO storage.buckets (id, name, public)
VALUES ('certificate-pdfs', 'certificate-pdfs', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('project-submissions', 'project-submissions', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Users read or upload own certificate PDFs" ON storage.objects;
CREATE POLICY "Users read or upload own certificate PDFs"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'certificate-pdfs'
    AND (public.is_admin_user() OR auth.uid()::text = (storage.foldername(name))[1])
  )
  WITH CHECK (
    bucket_id = 'certificate-pdfs'
    AND (public.is_admin_user() OR auth.uid()::text = (storage.foldername(name))[1])
  );

DROP POLICY IF EXISTS "Students manage own project submission files" ON storage.objects;
CREATE POLICY "Students manage own project submission files"
  ON storage.objects FOR ALL TO authenticated
  USING (
    bucket_id = 'project-submissions'
    AND (public.is_admin_user() OR auth.uid()::text = (storage.foldername(name))[1])
  )
  WITH CHECK (
    bucket_id = 'project-submissions'
    AND (public.is_admin_user() OR auth.uid()::text = (storage.foldername(name))[1])
  );
