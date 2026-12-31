import { supabase } from '../admin/services/supabase';

export const DEFAULT_COMPLETION_RULES = {
  min_progress_percent: 100,
  require_required_lessons: true,
  require_quizzes_passed: true,
  require_exercises_completed: false,
  require_projects_approved: false,
};

export const DEFAULT_CERTIFICATE_RULES = {
  enabled: true,
  auto_issue: true,
  require_all_assessments: true,
  require_project_approval: false,
  min_score_percent: 60,
  min_progress_percent: 100,
};

export const DEFAULT_SCHEDULE_CONFIG = {
  access_duration_days: null,
  drip_enabled: false,
  drip_interval_days: 7,
  grace_period_days: 0,
  cohort_start_at: null,
  cohort_end_at: null,
  timezone: 'Asia/Kolkata',
};

export const DEFAULT_EXPERIENCE_SETTINGS = {
  allow_free_preview: true,
  show_estimated_duration: true,
  enable_bookmarks: true,
  enable_notes: true,
  enable_transcripts: true,
  enable_qna: false,
  default_playback_speed: 1,
};

export const DEFAULT_NOTIFICATION_SETTINGS = {
  notify_on_enroll: true,
  notify_on_module_unlock: true,
  notify_on_deadline: true,
  notify_on_certificate: true,
  reminder_days_before_deadline: 3,
};

export const DEFAULT_ADVANCED_SETTINGS = {
  allow_admin_overrides: true,
  strict_prerequisites: true,
  prevent_skipping_required_video: false,
  max_quiz_retakes_override: null,
  custom_completion_message: '',
};

export function normalizeCourseRules(course = {}) {
  return {
    enrollment_mode: course.enrollment_mode || 'open',
    enrollment_enabled: course.enrollment_enabled !== false,
    enrollment_start_at: course.enrollment_start_at || '',
    enrollment_end_at: course.enrollment_end_at || '',
    max_enrollment_capacity: course.max_enrollment_capacity ?? '',
    prerequisite_mode: course.prerequisite_mode || 'all',
    progression_mode: course.progression_mode || 'free',
    completion_rules: {
      ...DEFAULT_COMPLETION_RULES,
      ...(course.completion_rules || {}),
    },
    certificate_rules: {
      ...DEFAULT_CERTIFICATE_RULES,
      enabled: course.certificate_rules?.enabled ?? (course.certificate_available !== false),
      ...(course.certificate_rules || {}),
    },
    schedule_config: {
      ...DEFAULT_SCHEDULE_CONFIG,
      ...(course.schedule_config || {}),
    },
    experience_settings: {
      ...DEFAULT_EXPERIENCE_SETTINGS,
      ...(course.experience_settings || {}),
    },
    notification_settings: {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      ...(course.notification_settings || {}),
    },
    advanced_settings: {
      ...DEFAULT_ADVANCED_SETTINGS,
      ...(course.advanced_settings || {}),
    },
  };
}

export function validateCourseRules(config, modules = [], prerequisites = []) {
  const errors = [];
  const warnings = [];

  if (config.enrollment_start_at && config.enrollment_end_at) {
    if (new Date(config.enrollment_start_at) >= new Date(config.enrollment_end_at)) {
      errors.push('Enrollment end date must be after enrollment start date.');
    }
  }

  if (
    config.max_enrollment_capacity !== '' &&
    config.max_enrollment_capacity !== null &&
    Number(config.max_enrollment_capacity) < 1
  ) {
    errors.push('Maximum enrollment capacity must be at least 1.');
  }

  const minProg = Number(config.completion_rules?.min_progress_percent ?? 100);
  if (Number.isNaN(minProg) || minProg < 1 || minProg > 100) {
    errors.push('Minimum completion progress must be between 1% and 100%.');
  }

  const certMinProg = Number(config.certificate_rules?.min_progress_percent ?? 100);
  if (Number.isNaN(certMinProg) || certMinProg < 1 || certMinProg > 100) {
    errors.push('Certificate minimum progress must be between 1% and 100%.');
  }

  const certMinScore = Number(config.certificate_rules?.min_score_percent ?? 60);
  if (Number.isNaN(certMinScore) || certMinScore < 0 || certMinScore > 100) {
    errors.push('Certificate minimum quiz score must be between 0% and 100%.');
  }

  if (config.schedule_config?.drip_enabled && Number(config.schedule_config?.drip_interval_days) < 1) {
    errors.push('Drip release interval must be at least 1 day.');
  }

  if (config.schedule_config?.cohort_start_at && config.schedule_config?.cohort_end_at) {
    if (new Date(config.schedule_config.cohort_start_at) >= new Date(config.schedule_config.cohort_end_at)) {
      errors.push('Cohort end date must be after cohort start date.');
    }
  }

  if (config.progression_mode !== 'free' && modules.length === 0) {
    warnings.push('Progression mode is sequential/gated, but this course currently has no modules.');
  }

  if (!config.enrollment_enabled && config.enrollment_mode === 'open') {
    warnings.push('Enrollment mode is Open, but the Enrollment Enabled toggle is currently OFF.');
  }

  if (prerequisites.length > 0 && config.advanced_settings?.strict_prerequisites === false) {
    warnings.push('Course prerequisites are defined, but Strict Prerequisites enforcement is disabled.');
  }

  const moduleIds = new Set(modules.map((m) => m.id));
  modules.forEach((m) => {
    if (m.prerequisite_module_id === m.id) {
      errors.push(`Module "${m.title}" cannot reference itself as a prerequisite.`);
    } else if (m.prerequisite_module_id && !moduleIds.has(m.prerequisite_module_id)) {
      warnings.push(`Module "${m.title}" references a prerequisite module that no longer exists.`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export function simulateStudentAccess({ config, modules = [], prerequisites = [], scenario = {} }) {
  const {
    isEnrolled = false,
    completedPrereqIds = [],
    completedModuleIds = [],
    completedLessonIds = [],
    quizScore = 80,
    daysSinceEnroll = 0,
    nowIso = new Date().toISOString(),
  } = scenario;

  const now = new Date(nowIso);
  let canEnroll = true;
  let enrollReason = 'Eligible to enroll';

  if (!config.enrollment_enabled || config.enrollment_mode === 'closed') {
    canEnroll = false;
    enrollReason = 'Enrollment is closed.';
  } else if (config.enrollment_mode === 'invite_only') {
    canEnroll = false;
    enrollReason = 'Invite-only course requires an admin grant.';
  } else if (config.enrollment_mode === 'approval_required') {
    canEnroll = false;
    enrollReason = 'Enrollment requires admin approval.';
  } else if (config.enrollment_start_at && now < new Date(config.enrollment_start_at)) {
    canEnroll = false;
    enrollReason = 'Enrollment window has not opened yet.';
  } else if (config.enrollment_end_at && now > new Date(config.enrollment_end_at)) {
    canEnroll = false;
    enrollReason = 'Enrollment deadline has passed.';
  } else if (prerequisites.length > 0 && config.advanced_settings?.strict_prerequisites !== false) {
    const mandatory = prerequisites.filter((p) => p.is_mandatory !== false);
    if (mandatory.length > 0) {
      const completedSet = new Set(completedPrereqIds);
      const metCount = mandatory.filter((p) => completedSet.has(p.prerequisite_course_id)).length;
      if (config.prerequisite_mode === 'any' && metCount === 0) {
        canEnroll = false;
        enrollReason = 'Must complete at least 1 prerequisite course.';
      } else if (config.prerequisite_mode !== 'any' && metCount < mandatory.length) {
        canEnroll = false;
        enrollReason = `Missing ${mandatory.length - metCount} mandatory prerequisite course(s).`;
      }
    }
  }

  const completedModSet = new Set(completedModuleIds);
  const completedLesSet = new Set(completedLessonIds);
  const dripEnabled = Boolean(config.schedule_config?.drip_enabled);
  const dripDays = Number(config.schedule_config?.drip_interval_days || 7);

  const moduleResults = modules.map((mod, idx) => {
    let unlocked = isEnrolled || canEnroll;
    let reason = 'Unlocked';

    if (!isEnrolled) {
      reason = canEnroll ? 'Previewable after enrollment' : enrollReason;
    }

    if (mod.availability_status === 'hidden') {
      unlocked = false;
      reason = 'Hidden by instructor';
    } else if (mod.availability_status === 'locked') {
      unlocked = false;
      reason = 'Locked by instructor';
    } else if (mod.release_at && now < new Date(mod.release_at)) {
      unlocked = false;
      reason = `Scheduled for ${new Date(mod.release_at).toLocaleDateString()}`;
    } else if (dripEnabled && idx > 0 && daysSinceEnroll < idx * dripDays) {
      unlocked = false;
      reason = `Drip unlocks on day ${idx * dripDays} (currently day ${daysSinceEnroll})`;
    } else if (
      (config.progression_mode !== 'free' || mod.unlock_after_previous) &&
      idx > 0 &&
      !completedModSet.has(modules[idx - 1].id)
    ) {
      unlocked = false;
      reason = `Requires completing "${modules[idx - 1].title}"`;
    } else if (mod.prerequisite_module_id && !completedModSet.has(mod.prerequisite_module_id)) {
      unlocked = false;
      reason = 'Requires prerequisite module completion';
    } else if (mod.min_assessment_score != null && quizScore < mod.min_assessment_score) {
      unlocked = false;
      reason = `Requires ${mod.min_assessment_score}% assessment score`;
    }

    const lessons = (mod.lessons || []).map((les, lIdx) => {
      let lesUnlocked = unlocked;
      let lesReason = unlocked ? 'Unlocked' : reason;

      if (lesUnlocked) {
        if (les.release_at && now < new Date(les.release_at)) {
          lesUnlocked = false;
          lesReason = `Scheduled for ${new Date(les.release_at).toLocaleDateString()}`;
        } else if (
          (config.progression_mode === 'sequential_lessons' || les.unlock_after_previous) &&
          lIdx > 0 &&
          !completedLesSet.has(mod.lessons[lIdx - 1].id)
        ) {
          lesUnlocked = false;
          lesReason = `Requires completing "${mod.lessons[lIdx - 1].title}"`;
        } else if (les.prerequisite_lesson_id && !completedLesSet.has(les.prerequisite_lesson_id)) {
          lesUnlocked = false;
          lesReason = 'Requires prerequisite lesson completion';
        }
      }

      if (!lesUnlocked && les.is_free_preview && config.experience_settings?.allow_free_preview !== false) {
        lesUnlocked = true;
        lesReason = 'Accessible via Free Preview';
      }

      return { id: les.id, title: les.title, unlocked: lesUnlocked, reason: lesReason };
    });

    return { id: mod.id, title: mod.title, unlocked, reason, lessons };
  });

  return { canEnroll, enrollReason, modules: moduleResults };
}

export const courseRulesService = {
  async getCourseRulesConfig(courseId) {
    const [courseRes, prereqRes, modulesRes, catalogRes, overridesRes] = await Promise.all([
      supabase.from('courses').select('*').eq('id', courseId).single(),
      supabase
        .from('course_prerequisites')
        .select('*, prerequisite_course:courses!course_prerequisites_prerequisite_course_id_fkey(id, title, slug, difficulty_level, publication_status)')
        .eq('course_id', courseId)
        .order('display_order', { ascending: true }),
      supabase
        .from('course_modules')
        .select('*, lessons:course_lessons(*)')
        .eq('course_id', courseId)
        .order('display_order', { ascending: true }),
      supabase
        .from('courses')
        .select('id, title, slug, difficulty_level, publication_status')
        .neq('id', courseId)
        .order('title', { ascending: true }),
      supabase
        .from('course_admin_override_logs')
        .select('*')
        .eq('course_id', courseId)
        .order('created_at', { ascending: false })
        .limit(25),
    ]);

    if (courseRes.error) return { data: null, error: courseRes.error };

    const sortedModules = (modulesRes.data || []).map((m) => ({
      ...m,
      lessons: (m.lessons || []).slice().sort((a, b) => (a.display_order || 0) - (b.display_order || 0)),
    }));

    return {
      data: {
        course: courseRes.data,
        rules: normalizeCourseRules(courseRes.data),
        prerequisites: prereqRes.data || [],
        modules: sortedModules,
        availableCourses: catalogRes.data || [],
        overrideLogs: overridesRes.data || [],
      },
      error: null,
    };
  },

  async saveCourseRulesConfig(courseId, rules, generalUpdates = {}) {
    const payload = {
      ...generalUpdates,
      enrollment_mode: rules.enrollment_mode,
      enrollment_enabled: Boolean(rules.enrollment_enabled),
      enrollment_start_at: rules.enrollment_start_at || null,
      enrollment_end_at: rules.enrollment_end_at || null,
      max_enrollment_capacity:
        rules.max_enrollment_capacity === '' || rules.max_enrollment_capacity === null
          ? null
          : Number(rules.max_enrollment_capacity),
      prerequisite_mode: rules.prerequisite_mode,
      progression_mode: rules.progression_mode,
      completion_rules: rules.completion_rules,
      certificate_rules: rules.certificate_rules,
      certificate_available: Boolean(rules.certificate_rules?.enabled ?? true),
      schedule_config: rules.schedule_config,
      experience_settings: rules.experience_settings,
      notification_settings: rules.notification_settings,
      advanced_settings: rules.advanced_settings,
      rules_updated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('courses')
      .update(payload)
      .eq('id', courseId)
      .select()
      .single();

    return { data, error };
  },

  async updateModuleRules(moduleId, updates) {
    const { data, error } = await supabase
      .from('course_modules')
      .update({
        availability_status: updates.availability_status,
        release_at: updates.release_at || null,
        prerequisite_module_id: updates.prerequisite_module_id || null,
        unlock_after_previous: Boolean(updates.unlock_after_previous),
        min_assessment_score:
          updates.min_assessment_score === '' || updates.min_assessment_score === null
            ? null
            : Number(updates.min_assessment_score),
        is_required: updates.is_required !== false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', moduleId)
      .select()
      .single();

    return { data, error };
  },

  async updateLessonRules(lessonId, updates) {
    const { data, error } = await supabase
      .from('course_lessons')
      .update({
        unlock_after_previous: Boolean(updates.unlock_after_previous),
        prerequisite_lesson_id: updates.prerequisite_lesson_id || null,
        required_quiz_score:
          updates.required_quiz_score === '' || updates.required_quiz_score === null
            ? null
            : Number(updates.required_quiz_score),
        release_at: updates.release_at || null,
        is_free_preview: Boolean(updates.is_free_preview),
        is_required: updates.is_required !== false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', lessonId)
      .select()
      .single();

    return { data, error };
  },

  async addPrerequisite(courseId, payload) {
    const { data, error } = await supabase
      .from('course_prerequisites')
      .insert({
        course_id: courseId,
        prerequisite_course_id: payload.prerequisite_course_id,
        is_mandatory: payload.is_mandatory !== false,
        min_progress_percent: Number(payload.min_progress_percent || 100),
        require_certificate: Boolean(payload.require_certificate),
        display_order: Number(payload.display_order || 0),
      })
      .select('*, prerequisite_course:courses!course_prerequisites_prerequisite_course_id_fkey(id, title, slug, difficulty_level, publication_status)')
      .single();

    return { data, error };
  },

  async removePrerequisite(prereqId) {
    const { error } = await supabase.from('course_prerequisites').delete().eq('id', prereqId);
    return { error };
  },

  async listCoursePrerequisites(courseId) {
    const { data, error } = await supabase
      .from('course_prerequisites')
      .select('*, prerequisite_course:courses!course_prerequisites_prerequisite_course_id_fkey(id, title, slug, difficulty_level, publication_status)')
      .eq('course_id', courseId)
      .order('display_order', { ascending: true });

    if (error) return { data: [], error };
    return { data: data || [], error: null };
  },

  async checkEnrollmentEligibility(courseId) {
    const { data, error } = await supabase.rpc('check_course_enrollment_eligibility', {
      p_course_id: courseId,
    });
    if (error) {
      return {
        data: { eligible: true, code: 'FALLBACK', reason: 'Eligibility check skipped', missing_prerequisites: [] },
        error,
      };
    }
    return { data, error: null };
  },

  async getCourseLockStates(courseId) {
    const { data, error } = await supabase.rpc('get_course_lock_states', {
      p_course_id: courseId,
    });
    if (error) {
      return { data: { modules: {}, lessons: {}, progression_mode: 'free' }, error };
    }
    return { data, error: null };
  },

  async searchEnrolledStudents(courseId) {
    const { data, error } = await supabase
      .from('student_enrollments')
      .select('user_id, status, progress_percent, enrolled_at')
      .eq('course_id', courseId)
      .order('enrolled_at', { ascending: false })
      .limit(50);
    return { data: data || [], error };
  },

  async logAdminOverride({ courseId, studentId, overrideType, targetId = null, reason, metadata = {} }) {
    const { data, error } = await supabase.rpc('log_course_admin_override', {
      p_course_id: courseId,
      p_student_id: studentId,
      p_override_type: overrideType,
      p_target_id: targetId || null,
      p_reason: reason,
      p_metadata: metadata,
    });
    return { data, error };
  },
};
