-- ============================================================================
-- LEARNDEPTH ACADEMY — COURSE BUILDER PHASE 8
-- Advanced Learning Rules, Prerequisites, Progression & Course Configuration
-- Idempotent migration extending Phase 1-7 tables and RPCs.
-- ============================================================================

-- 1. Extend public.courses with structured configuration columns
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS enrollment_mode TEXT NOT NULL DEFAULT 'open'
    CHECK (enrollment_mode IN ('open', 'invite_only', 'approval_required', 'closed')),
  ADD COLUMN IF NOT EXISTS enrollment_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS enrollment_start_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS enrollment_end_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS max_enrollment_capacity INTEGER
    CHECK (max_enrollment_capacity IS NULL OR max_enrollment_capacity >= 1),
  ADD COLUMN IF NOT EXISTS prerequisite_mode TEXT NOT NULL DEFAULT 'all'
    CHECK (prerequisite_mode IN ('all', 'any')),
  ADD COLUMN IF NOT EXISTS progression_mode TEXT NOT NULL DEFAULT 'free'
    CHECK (progression_mode IN ('free', 'sequential_modules', 'sequential_lessons', 'milestone_gated')),
  ADD COLUMN IF NOT EXISTS completion_rules JSONB NOT NULL DEFAULT '{
    "min_progress_percent": 100,
    "require_required_lessons": true,
    "require_quizzes_passed": true,
    "require_exercises_completed": false,
    "require_projects_approved": false
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS certificate_rules JSONB NOT NULL DEFAULT '{
    "enabled": true,
    "auto_issue": true,
    "require_all_assessments": true,
    "require_project_approval": false,
    "min_score_percent": 60,
    "min_progress_percent": 100
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS schedule_config JSONB NOT NULL DEFAULT '{
    "access_duration_days": null,
    "drip_enabled": false,
    "drip_interval_days": 7,
    "grace_period_days": 0,
    "cohort_start_at": null,
    "cohort_end_at": null,
    "timezone": "Asia/Kolkata"
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS experience_settings JSONB NOT NULL DEFAULT '{
    "allow_free_preview": true,
    "show_estimated_duration": true,
    "enable_bookmarks": true,
    "enable_notes": true,
    "enable_transcripts": true,
    "enable_qna": false,
    "default_playback_speed": 1
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS notification_settings JSONB NOT NULL DEFAULT '{
    "notify_on_enroll": true,
    "notify_on_module_unlock": true,
    "notify_on_deadline": true,
    "notify_on_certificate": true,
    "reminder_days_before_deadline": 3
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS advanced_settings JSONB NOT NULL DEFAULT '{
    "allow_admin_overrides": true,
    "strict_prerequisites": true,
    "prevent_skipping_required_video": false,
    "max_quiz_retakes_override": null,
    "custom_completion_message": ""
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS rules_updated_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_courses_enrollment_mode ON public.courses(enrollment_mode, enrollment_enabled);
CREATE INDEX IF NOT EXISTS idx_courses_progression_mode ON public.courses(progression_mode);

-- 2. Extend public.course_modules with release & progression rules
ALTER TABLE public.course_modules
  ADD COLUMN IF NOT EXISTS release_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS prerequisite_module_id UUID REFERENCES public.course_modules(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS min_assessment_score INTEGER
    CHECK (min_assessment_score IS NULL OR (min_assessment_score >= 0 AND min_assessment_score <= 100)),
  ADD COLUMN IF NOT EXISTS availability_status TEXT NOT NULL DEFAULT 'active'
    CHECK (availability_status IN ('active', 'locked', 'scheduled', 'hidden'));

CREATE INDEX IF NOT EXISTS idx_course_modules_prereq ON public.course_modules(prerequisite_module_id);

-- 3. Extend public.course_lessons with granular gating rules
ALTER TABLE public.course_lessons
  ADD COLUMN IF NOT EXISTS unlock_after_previous BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS prerequisite_lesson_id UUID REFERENCES public.course_lessons(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS required_quiz_id UUID REFERENCES public.quizzes(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS required_quiz_score INTEGER
    CHECK (required_quiz_score IS NULL OR (required_quiz_score >= 0 AND required_quiz_score <= 100)),
  ADD COLUMN IF NOT EXISTS release_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS manual_release_approved BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_course_lessons_prereq ON public.course_lessons(prerequisite_lesson_id);

-- 4. Normalized Course Prerequisites Table + Cycle Detection
CREATE TABLE IF NOT EXISTS public.course_prerequisites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  prerequisite_course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  is_mandatory BOOLEAN NOT NULL DEFAULT true,
  min_progress_percent INTEGER NOT NULL DEFAULT 100 CHECK (min_progress_percent BETWEEN 1 AND 100),
  require_certificate BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (course_id, prerequisite_course_id),
  CHECK (course_id <> prerequisite_course_id)
);

CREATE INDEX IF NOT EXISTS idx_course_prerequisites_course ON public.course_prerequisites(course_id, display_order);
CREATE INDEX IF NOT EXISTS idx_course_prerequisites_prereq ON public.course_prerequisites(prerequisite_course_id);

-- Prevent circular prerequisite graphs (A -> B -> C -> A)
CREATE OR REPLACE FUNCTION public.prevent_course_prerequisite_cycle()
RETURNS TRIGGER AS $$
DECLARE
  v_has_cycle BOOLEAN;
BEGIN
  IF NEW.course_id = NEW.prerequisite_course_id THEN
    RAISE EXCEPTION 'A course cannot be a prerequisite of itself.';
  END IF;

  WITH RECURSIVE graph AS (
    SELECT prerequisite_course_id AS node_id
    FROM public.course_prerequisites
    WHERE course_id = NEW.prerequisite_course_id
    UNION
    SELECT cp.prerequisite_course_id
    FROM public.course_prerequisites cp
    INNER JOIN graph g ON cp.course_id = g.node_id
  )
  SELECT EXISTS (SELECT 1 FROM graph WHERE node_id = NEW.course_id)
  INTO v_has_cycle;

  IF v_has_cycle THEN
    RAISE EXCEPTION 'Circular prerequisite detected: adding this dependency creates a loop.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_course_prerequisite_cycle ON public.course_prerequisites;
CREATE TRIGGER trg_prevent_course_prerequisite_cycle
  BEFORE INSERT OR UPDATE ON public.course_prerequisites
  FOR EACH ROW EXECUTE FUNCTION public.prevent_course_prerequisite_cycle();

ALTER TABLE public.course_prerequisites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public view prerequisites for published courses" ON public.course_prerequisites;
CREATE POLICY "Public view prerequisites for published courses"
  ON public.course_prerequisites FOR SELECT
  TO public
  USING (
    EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_prerequisites.course_id
        AND (c.publication_status = 'published' OR public.is_admin_user())
    )
  );

DROP POLICY IF EXISTS "Admins manage course prerequisites" ON public.course_prerequisites;
CREATE POLICY "Admins manage course prerequisites"
  ON public.course_prerequisites FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- 5. Audited Administrative Override Logs
CREATE TABLE IF NOT EXISTS public.course_admin_override_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  override_type TEXT NOT NULL CHECK (
    override_type IN (
      'unlock_module',
      'unlock_lesson',
      'bypass_prerequisite',
      'extend_deadline',
      'force_complete',
      'grant_enrollment'
    )
  ),
  target_id UUID,
  reason TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_override_logs_course_student
  ON public.course_admin_override_logs(course_id, student_id, created_at DESC);

ALTER TABLE public.course_admin_override_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage override logs" ON public.course_admin_override_logs;
CREATE POLICY "Admins manage override logs"
  ON public.course_admin_override_logs FOR ALL
  TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

DROP POLICY IF EXISTS "Students view own override logs" ON public.course_admin_override_logs;
CREATE POLICY "Students view own override logs"
  ON public.course_admin_override_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

-- 6. Server-Side Enrollment Eligibility Verification RPC
CREATE OR REPLACE FUNCTION public.check_course_enrollment_eligibility(p_course_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID;
  v_course public.courses%ROWTYPE;
  v_existing_enrollment public.student_enrollments%ROWTYPE;
  v_active_count INTEGER := 0;
  v_prereq RECORD;
  v_missing JSONB := '[]'::jsonb;
  v_total_mandatory INTEGER := 0;
  v_met_mandatory INTEGER := 0;
  v_has_bypass BOOLEAN := false;
  v_prereq_met BOOLEAN;
BEGIN
  v_user_id := auth.uid();

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'code', 'COURSE_NOT_FOUND',
      'reason', 'Course not found.',
      'missing_prerequisites', '[]'::jsonb
    );
  END IF;

  IF v_course.publication_status <> 'published' AND NOT public.is_admin_user() THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'code', 'NOT_PUBLISHED',
      'reason', 'Course is not published yet.',
      'missing_prerequisites', '[]'::jsonb
    );
  END IF;

  -- Already enrolled?
  IF v_user_id IS NOT NULL THEN
    SELECT * INTO v_existing_enrollment
    FROM public.student_enrollments
    WHERE user_id = v_user_id AND (course_id = v_course.id OR course_slug = v_course.slug)
    LIMIT 1;
    IF FOUND THEN
      RETURN jsonb_build_object(
        'eligible', true,
        'code', 'ALREADY_ENROLLED',
        'reason', 'You are already enrolled in this course.',
        'already_enrolled', true,
        'missing_prerequisites', '[]'::jsonb
      );
    END IF;
  END IF;

  -- Check enrollment toggle & mode
  IF NOT COALESCE(v_course.enrollment_enabled, true) OR v_course.enrollment_mode = 'closed' THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'code', 'ENROLLMENT_CLOSED',
      'reason', 'Enrollment for this course is currently closed.',
      'missing_prerequisites', '[]'::jsonb
    );
  END IF;

  IF v_course.enrollment_mode = 'invite_only' THEN
    IF v_user_id IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1 FROM public.course_admin_override_logs
        WHERE course_id = p_course_id AND student_id = v_user_id AND override_type = 'grant_enrollment'
      ) INTO v_has_bypass;
    END IF;
    IF NOT v_has_bypass AND NOT public.is_admin_user() THEN
      RETURN jsonb_build_object(
        'eligible', false,
        'code', 'INVITE_ONLY',
        'reason', 'This course is invite-only. Contact LearnDepth Academy for access.',
        'missing_prerequisites', '[]'::jsonb
      );
    END IF;
  END IF;

  IF v_course.enrollment_mode = 'approval_required' AND NOT public.is_admin_user() THEN
    SELECT EXISTS (
      SELECT 1 FROM public.course_admin_override_logs
      WHERE course_id = p_course_id AND student_id = v_user_id AND override_type = 'grant_enrollment'
    ) INTO v_has_bypass;
    IF NOT v_has_bypass THEN
      RETURN jsonb_build_object(
        'eligible', false,
        'code', 'APPROVAL_REQUIRED',
        'reason', 'Enrollment requires instructor or admin approval.',
        'missing_prerequisites', '[]'::jsonb
      );
    END IF;
  END IF;

  -- Check enrollment window
  IF v_course.enrollment_start_at IS NOT NULL AND now() < v_course.enrollment_start_at THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'code', 'NOT_STARTED',
      'reason', format('Enrollment opens on %s.', to_char(v_course.enrollment_start_at AT TIME ZONE 'UTC', 'Mon DD, YYYY HH24:MI UTC')),
      'enrollment_start_at', v_course.enrollment_start_at,
      'missing_prerequisites', '[]'::jsonb
    );
  END IF;

  IF v_course.enrollment_end_at IS NOT NULL AND now() > v_course.enrollment_end_at THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'code', 'WINDOW_ENDED',
      'reason', 'The enrollment deadline for this course has passed.',
      'enrollment_end_at', v_course.enrollment_end_at,
      'missing_prerequisites', '[]'::jsonb
    );
  END IF;

  -- Check capacity
  SELECT COUNT(*) INTO v_active_count
  FROM public.student_enrollments
  WHERE course_id = p_course_id AND COALESCE(status, 'enrolled') <> 'dropped';

  IF v_course.max_enrollment_capacity IS NOT NULL AND v_active_count >= v_course.max_enrollment_capacity THEN
    RETURN jsonb_build_object(
      'eligible', false,
      'code', 'CAPACITY_FULL',
      'reason', format('This cohort is full (%s/%s seats filled).', v_active_count, v_course.max_enrollment_capacity),
      'current_enrollments', v_active_count,
      'max_capacity', v_course.max_enrollment_capacity,
      'missing_prerequisites', '[]'::jsonb
    );
  END IF;

  -- Check prerequisites if strict_prerequisites is enabled
  IF COALESCE((v_course.advanced_settings->>'strict_prerequisites')::boolean, true) THEN
    IF v_user_id IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1 FROM public.course_admin_override_logs
        WHERE course_id = p_course_id AND student_id = v_user_id AND override_type = 'bypass_prerequisite'
      ) INTO v_has_bypass;
    END IF;

    IF NOT v_has_bypass AND NOT public.is_admin_user() THEN
      FOR v_prereq IN
        SELECT cp.*, c.title AS prereq_title, c.slug AS prereq_slug
        FROM public.course_prerequisites cp
        JOIN public.courses c ON c.id = cp.prerequisite_course_id
        WHERE cp.course_id = p_course_id AND cp.is_mandatory = true
        ORDER BY cp.display_order ASC
      LOOP
        v_total_mandatory := v_total_mandatory + 1;
        v_prereq_met := false;

        IF v_user_id IS NOT NULL THEN
          SELECT EXISTS (
            SELECT 1 FROM public.student_enrollments se
            WHERE se.user_id = v_user_id
              AND (se.course_id = v_prereq.prerequisite_course_id OR se.course_slug = v_prereq.prereq_slug)
              AND COALESCE(se.progress_percent, 0) >= v_prereq.min_progress_percent
              AND (
                NOT v_prereq.require_certificate
                OR EXISTS (
                  SELECT 1 FROM public.certificates cert
                  WHERE cert.user_id = v_user_id AND cert.course_id = v_prereq.prerequisite_course_id
                )
              )
          ) INTO v_prereq_met;
        END IF;

        IF v_prereq_met THEN
          v_met_mandatory := v_met_mandatory + 1;
        ELSE
          v_missing := v_missing || jsonb_build_object(
            'course_id', v_prereq.prerequisite_course_id,
            'title', v_prereq.prereq_title,
            'slug', v_prereq.prereq_slug,
            'min_progress_percent', v_prereq.min_progress_percent,
            'require_certificate', v_prereq.require_certificate
          );
        END IF;
      END LOOP;

      IF v_total_mandatory > 0 THEN
        IF (v_course.prerequisite_mode = 'all' AND v_met_mandatory < v_total_mandatory)
           OR (v_course.prerequisite_mode = 'any' AND v_met_mandatory = 0) THEN
          RETURN jsonb_build_object(
            'eligible', false,
            'code', 'PREREQUISITES_NOT_MET',
            'reason', CASE
              WHEN v_course.prerequisite_mode = 'any' THEN 'Complete at least one prerequisite course before enrolling.'
              ELSE 'Complete all required prerequisite courses before enrolling.'
            END,
            'prerequisite_mode', v_course.prerequisite_mode,
            'current_enrollments', v_active_count,
            'max_capacity', v_course.max_enrollment_capacity,
            'missing_prerequisites', v_missing
          );
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'eligible', true,
    'code', 'ELIGIBLE',
    'reason', 'Eligible to enroll.',
    'current_enrollments', v_active_count,
    'max_capacity', v_course.max_enrollment_capacity,
    'missing_prerequisites', '[]'::jsonb
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.check_course_enrollment_eligibility(UUID) TO anon, authenticated;

-- 7. Update enroll_in_free_course to enforce Phase 8 eligibility rules
CREATE OR REPLACE FUNCTION public.enroll_in_free_course(p_course_id UUID)
RETURNS public.student_enrollments AS $$
DECLARE
  v_user_id UUID;
  v_user_status TEXT;
  v_course public.courses%ROWTYPE;
  v_existing public.student_enrollments%ROWTYPE;
  v_inserted public.student_enrollments%ROWTYPE;
  v_elig JSONB;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to enroll.';
  END IF;

  SELECT status INTO v_user_status FROM public.profiles WHERE id = v_user_id;
  IF v_user_status = 'inactive' THEN
    RAISE EXCEPTION 'Account is inactive.';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND OR v_course.publication_status <> 'published' THEN
    RAISE EXCEPTION 'Course is not available for enrollment.';
  END IF;

  IF v_course.access_type <> 'free' THEN
    RAISE EXCEPTION 'This course requires paid or membership access.';
  END IF;

  SELECT * INTO v_existing
  FROM public.student_enrollments
  WHERE user_id = v_user_id AND (course_id = v_course.id OR course_slug = v_course.slug)
  LIMIT 1;

  IF FOUND THEN
    IF v_existing.course_id IS NULL THEN
      UPDATE public.student_enrollments
      SET course_id = v_course.id
      WHERE id = v_existing.id
      RETURNING * INTO v_existing;
    END IF;
    RETURN v_existing;
  END IF;

  -- Phase 8 server-side eligibility verification (window, capacity, mode, prerequisites)
  v_elig := public.check_course_enrollment_eligibility(p_course_id);
  IF NOT COALESCE((v_elig->>'eligible')::boolean, false) THEN
    RAISE EXCEPTION '%', COALESCE(v_elig->>'reason', 'You are not eligible to enroll in this course.');
  END IF;

  INSERT INTO public.student_enrollments (
    user_id, course_id, course_slug, course_title, status, progress_percent
  )
  VALUES (
    v_user_id, v_course.id, v_course.slug, v_course.title, 'enrolled', 0
  )
  RETURNING * INTO v_inserted;

  RETURN v_inserted;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.enroll_in_free_course(UUID) TO authenticated;

-- 8. Server-Side Module & Lesson Lock Evaluation RPC
CREATE OR REPLACE FUNCTION public.get_course_lock_states(p_course_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID;
  v_is_admin BOOLEAN;
  v_course public.courses%ROWTYPE;
  v_enrollment public.student_enrollments%ROWTYPE;
  v_mod RECORD;
  v_les RECORD;
  v_prev_mod_id UUID := NULL;
  v_prev_mod_done BOOLEAN := true;
  v_prev_les_id UUID := NULL;
  v_prev_les_done BOOLEAN := true;
  v_mod_index INTEGER := 0;
  v_drip_enabled BOOLEAN := false;
  v_drip_days INTEGER := 7;
  v_drip_unlock_at TIMESTAMPTZ;
  v_unlocked BOOLEAN;
  v_reason TEXT;
  v_code TEXT;
  v_overridden BOOLEAN;
  v_prereq_done BOOLEAN;
  v_quiz_passed BOOLEAN;
  v_mod_states JSONB := '{}'::jsonb;
  v_les_states JSONB := '{}'::jsonb;
  v_mod_unlocked BOOLEAN;
  v_mod_reason TEXT;
BEGIN
  v_user_id := auth.uid();
  v_is_admin := public.is_admin_user();

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('modules', '{}'::jsonb, 'lessons', '{}'::jsonb);
  END IF;

  IF v_user_id IS NOT NULL THEN
    SELECT * INTO v_enrollment
    FROM public.student_enrollments
    WHERE user_id = v_user_id AND (course_id = v_course.id OR course_slug = v_course.slug)
    LIMIT 1;
  END IF;

  v_drip_enabled := COALESCE((v_course.schedule_config->>'drip_enabled')::boolean, false);
  v_drip_days := COALESCE((v_course.schedule_config->>'drip_interval_days')::integer, 7);

  FOR v_mod IN
    SELECT m.*
    FROM public.course_modules m
    WHERE m.course_id = p_course_id
    ORDER BY m.display_order ASC, m.created_at ASC
  LOOP
    v_unlocked := true;
    v_reason := NULL;
    v_code := 'UNLOCKED';
    v_overridden := false;

    IF v_user_id IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1 FROM public.course_admin_override_logs
        WHERE course_id = p_course_id
          AND student_id = v_user_id
          AND override_type = 'unlock_module'
          AND target_id = v_mod.id
      ) INTO v_overridden;
    END IF;

    IF NOT v_overridden AND NOT v_is_admin THEN
      IF v_mod.availability_status = 'hidden' THEN
        v_unlocked := false;
        v_code := 'HIDDEN';
        v_reason := 'This module is currently hidden by the instructor.';
      ELSIF v_mod.availability_status = 'locked' THEN
        v_unlocked := false;
        v_code := 'MANUALLY_LOCKED';
        v_reason := 'This module is locked by the instructor.';
      ELSIF v_mod.release_at IS NOT NULL AND now() < v_mod.release_at THEN
        v_unlocked := false;
        v_code := 'SCHEDULED_RELEASE';
        v_reason := format('Unlocks on %s.', to_char(v_mod.release_at AT TIME ZONE 'UTC', 'Mon DD, YYYY'));
      ELSIF v_drip_enabled AND v_mod_index > 0 AND v_enrollment.enrolled_at IS NOT NULL THEN
        v_drip_unlock_at := v_enrollment.enrolled_at + make_interval(days => v_mod_index * v_drip_days);
        IF now() < v_drip_unlock_at THEN
          v_unlocked := false;
          v_code := 'DRIP_SCHEDULE';
          v_reason := format('Scheduled drip release on %s.', to_char(v_drip_unlock_at AT TIME ZONE 'UTC', 'Mon DD, YYYY'));
        END IF;
      END IF;

      -- Sequential or explicit prerequisite module check
      IF v_unlocked AND (
        v_course.progression_mode IN ('sequential_modules', 'sequential_lessons', 'milestone_gated')
        OR COALESCE(v_mod.unlock_after_previous, false)
      ) AND v_prev_mod_id IS NOT NULL AND NOT v_prev_mod_done THEN
        v_unlocked := false;
        v_code := 'PREVIOUS_MODULE_REQUIRED';
        v_reason := 'Complete the previous module to unlock this module.';
      END IF;

      IF v_unlocked AND v_mod.prerequisite_module_id IS NOT NULL THEN
        SELECT NOT EXISTS (
          SELECT 1 FROM public.course_lessons cl
          WHERE cl.module_id = v_mod.prerequisite_module_id
            AND COALESCE(cl.is_required, true) = true
            AND NOT EXISTS (
              SELECT 1 FROM public.student_lesson_progress slp
              WHERE slp.user_id = v_user_id AND slp.lesson_id = cl.id AND slp.status = 'completed'
            )
        ) INTO v_prereq_done;

        IF NOT v_prereq_done THEN
          v_unlocked := false;
          v_code := 'PREREQ_MODULE_REQUIRED';
          v_reason := 'Complete the required prerequisite module first.';
        END IF;
      END IF;
    END IF;

    v_mod_states := v_mod_states || jsonb_build_object(
      v_mod.id::text,
      jsonb_build_object(
        'unlocked', v_unlocked,
        'code', v_code,
        'reason', v_reason,
        'release_at', v_mod.release_at,
        'prerequisite_module_id', v_mod.prerequisite_module_id,
        'overridden', v_overridden
      )
    );

    v_mod_unlocked := v_unlocked;
    v_mod_reason := v_reason;

    -- Evaluate lessons inside this module
    FOR v_les IN
      SELECT l.*
      FROM public.course_lessons l
      WHERE l.module_id = v_mod.id
      ORDER BY l.display_order ASC, l.created_at ASC
    LOOP
      v_unlocked := v_mod_unlocked;
      v_code := CASE WHEN v_mod_unlocked THEN 'UNLOCKED' ELSE 'MODULE_LOCKED' END;
      v_reason := v_mod_reason;
      v_overridden := false;

      IF v_user_id IS NOT NULL THEN
        SELECT EXISTS (
          SELECT 1 FROM public.course_admin_override_logs
          WHERE course_id = p_course_id
            AND student_id = v_user_id
            AND override_type = 'unlock_lesson'
            AND target_id = v_les.id
        ) INTO v_overridden;
      END IF;

      IF v_overridden OR v_is_admin THEN
        v_unlocked := true;
        v_code := 'UNLOCKED';
        v_reason := NULL;
      ELSIF v_unlocked THEN
        IF v_les.release_at IS NOT NULL AND now() < v_les.release_at THEN
          v_unlocked := false;
          v_code := 'SCHEDULED_RELEASE';
          v_reason := format('Lesson unlocks on %s.', to_char(v_les.release_at AT TIME ZONE 'UTC', 'Mon DD, YYYY'));
        ELSIF (v_course.progression_mode = 'sequential_lessons' OR COALESCE(v_les.unlock_after_previous, false))
              AND v_prev_les_id IS NOT NULL AND NOT v_prev_les_done THEN
          v_unlocked := false;
          v_code := 'PREVIOUS_LESSON_REQUIRED';
          v_reason := 'Complete the previous lesson to unlock this lesson.';
        ELSIF v_les.prerequisite_lesson_id IS NOT NULL THEN
          SELECT EXISTS (
            SELECT 1 FROM public.student_lesson_progress slp
            WHERE slp.user_id = v_user_id
              AND slp.lesson_id = v_les.prerequisite_lesson_id
              AND slp.status = 'completed'
          ) INTO v_prereq_done;
          IF NOT v_prereq_done THEN
            v_unlocked := false;
            v_code := 'PREREQ_LESSON_REQUIRED';
            v_reason := 'Complete the prerequisite lesson first.';
          END IF;
        ELSIF v_les.required_quiz_id IS NOT NULL THEN
          SELECT EXISTS (
            SELECT 1 FROM public.quiz_attempts qa
            WHERE qa.user_id = v_user_id
              AND qa.quiz_id = v_les.required_quiz_id
              AND qa.passed = true
              AND (v_les.required_quiz_score IS NULL OR qa.score_percent >= v_les.required_quiz_score)
          ) INTO v_quiz_passed;
          IF NOT v_quiz_passed THEN
            v_unlocked := false;
            v_code := 'QUIZ_PASS_REQUIRED';
            v_reason := CASE
              WHEN v_les.required_quiz_score IS NOT NULL THEN format('Score at least %s%% on the required quiz to unlock.', v_les.required_quiz_score)
              ELSE 'Pass the required quiz to unlock this lesson.'
            END;
          END IF;
        END IF;
      END IF;

      -- Free preview lessons are always accessible when experience_settings allows it
      IF NOT v_unlocked AND COALESCE(v_les.is_free_preview, false)
         AND COALESCE((v_course.experience_settings->>'allow_free_preview')::boolean, true) THEN
        v_unlocked := true;
        v_code := 'FREE_PREVIEW';
        v_reason := NULL;
      END IF;

      v_les_states := v_les_states || jsonb_build_object(
        v_les.id::text,
        jsonb_build_object(
          'unlocked', v_unlocked,
          'code', v_code,
          'reason', v_reason,
          'release_at', v_les.release_at,
          'prerequisite_lesson_id', v_les.prerequisite_lesson_id,
          'overridden', v_overridden
        )
      );

      -- Track whether this lesson is completed for next-lesson sequential check
      v_prev_les_id := v_les.id;
      IF v_user_id IS NULL THEN
        v_prev_les_done := false;
      ELSE
        SELECT EXISTS (
          SELECT 1 FROM public.student_lesson_progress slp
          WHERE slp.user_id = v_user_id AND slp.lesson_id = v_les.id AND slp.status = 'completed'
        ) INTO v_prev_les_done;
      END IF;
    END LOOP;

    -- Track whether this module's required lessons are completed for next-module sequential check
    v_prev_mod_id := v_mod.id;
    IF v_user_id IS NULL THEN
      v_prev_mod_done := false;
    ELSE
      SELECT NOT EXISTS (
        SELECT 1 FROM public.course_lessons cl
        WHERE cl.module_id = v_mod.id
          AND COALESCE(cl.is_required, true) = true
          AND NOT EXISTS (
            SELECT 1 FROM public.student_lesson_progress slp
            WHERE slp.user_id = v_user_id AND slp.lesson_id = cl.id AND slp.status = 'completed'
          )
      ) INTO v_prev_mod_done;
    END IF;

    v_mod_index := v_mod_index + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'progression_mode', v_course.progression_mode,
    'is_admin_preview', v_is_admin,
    'modules', v_mod_states,
    'lessons', v_les_states
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.get_course_lock_states(UUID) TO anon, authenticated;

-- 9. Audited Admin Override RPC
CREATE OR REPLACE FUNCTION public.log_course_admin_override(
  p_course_id UUID,
  p_student_id UUID,
  p_override_type TEXT,
  p_target_id UUID,
  p_reason TEXT,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS public.course_admin_override_logs AS $$
DECLARE
  v_row public.course_admin_override_logs%ROWTYPE;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Only administrators may perform course rule overrides.';
  END IF;

  INSERT INTO public.course_admin_override_logs (
    course_id, student_id, admin_id, override_type, target_id, reason, metadata
  )
  VALUES (
    p_course_id, p_student_id, auth.uid(), p_override_type, p_target_id, COALESCE(NULLIF(trim(p_reason), ''), 'Admin override'), COALESCE(p_metadata, '{}'::jsonb)
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.log_course_admin_override(UUID, UUID, TEXT, UUID, TEXT, JSONB) TO authenticated;

-- 10. Extend recalculate_course_progress to honor Phase 8 completion_rules & certificate_rules
-- Preserves RETURNS public.student_enrollments from Phase 3/4 so existing callers work seamlessly.
CREATE OR REPLACE FUNCTION public.recalculate_course_progress(p_user_id UUID, p_course_id UUID)
RETURNS public.student_enrollments AS $$
DECLARE
  v_course public.courses%ROWTYPE;
  v_enrollment public.student_enrollments%ROWTYPE;
  v_total_lessons INTEGER := 0;
  v_completed_lessons INTEGER := 0;
  v_required_quizzes INTEGER := 0;
  v_passed_quizzes INTEGER := 0;
  v_mandatory_projects INTEGER := 0;
  v_approved_projects INTEGER := 0;
  v_projects_ok BOOLEAN := true;
  v_min_progress INTEGER := 100;
  v_require_required BOOLEAN := true;
  v_require_quizzes BOOLEAN := true;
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

  v_min_progress := COALESCE((v_course.completion_rules->>'min_progress_percent')::integer, 100);
  v_require_required := COALESCE((v_course.completion_rules->>'require_required_lessons')::boolean, true);
  v_require_quizzes := COALESCE((v_course.completion_rules->>'require_quizzes_passed')::boolean, true);
  v_require_projects := COALESCE((v_course.completion_rules->>'require_projects_approved')::boolean, false);
  v_cert_enabled := COALESCE((v_course.certificate_rules->>'enabled')::boolean, COALESCE(v_course.certificate_available, true));
  v_cert_min_progress := COALESCE((v_course.certificate_rules->>'min_progress_percent')::integer, v_min_progress);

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
      JOIN public.quiz_attempts qa ON qa.quiz_id = cl.quiz_id AND qa.user_id = p_user_id AND qa.passed = true
      WHERE cm.course_id = p_course_id
        AND cl.publication_status = 'published'
        AND cl.quiz_id IS NOT NULL
        AND COALESCE(cl.is_required, true) = true;
    END IF;
  END IF;

  -- Check mandatory projects (both Phase 4 is_mandatory_for_certificate and Phase 8 require_projects_approved)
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
