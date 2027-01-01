import { supabase } from '../admin/services/supabase';
import { normalizeCourseRules, validateCourseRules } from './courseRulesService';
import { courseBuilderService } from './courseBuilderService';

export function isValidHttpUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidVideoUrl(value, provider = '') {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!isValidHttpUrl(trimmed)) return false;
  if (provider === 'youtube') {
    return /youtube\.com|youtu\.be/i.test(trimmed);
  }
  if (provider === 'vimeo') {
    return /vimeo\.com/i.test(trimmed);
  }
  return true;
}

export const courseQualityService = {
  async runCourseQualityAudit(courseId) {
    const [
      courseRes,
      modulesRes,
      lessonsRes,
      resourcesRes,
      quizzesRes,
      exercisesRes,
      projectsRes,
      prereqRes,
      historyRes,
    ] = await Promise.all([
      supabase.from('courses').select('*, category:course_categories(id, name, slug)').eq('id', courseId).single(),
      supabase.from('course_modules').select('*').eq('course_id', courseId).order('display_order', { ascending: true }),
      supabase.from('course_lessons').select('*, module:course_modules!inner(id, course_id, title)').eq('module.course_id', courseId).order('display_order', { ascending: true }),
      supabase.from('lesson_resources').select('id, lesson_id, title, resource_type, storage_path, external_url, file_size, mime_type').eq('course_id', courseId),
      supabase.from('quizzes').select('id, lesson_id, title, passing_score, max_attempts, publication_status, questions:quiz_questions(id, marks)').eq('course_id', courseId),
      supabase.from('practical_exercises').select('id, lesson_id, title, instructions, language, publication_status').eq('course_id', courseId),
      supabase.from('projects').select('id, title, instructions, deliverables, evaluation_type, publication_status, rubric:project_rubric_criteria(id)').eq('course_id', courseId),
      supabase.from('course_prerequisites').select('id, prerequisite_course_id, is_mandatory').eq('course_id', courseId),
      supabase.from('course_publication_history').select('*').eq('course_id', courseId).order('created_at', { ascending: false }).limit(20),
    ]);

    if (courseRes.error || !courseRes.data) {
      return { data: null, error: courseRes.error || new Error('Course not found') };
    }

    const course = courseRes.data;
    const modules = modulesRes.data || [];
    const lessons = lessonsRes.data || [];
    const resources = resourcesRes.data || [];
    const quizzes = quizzesRes.data || [];
    const exercises = exercisesRes.data || [];
    const projects = projectsRes.data || [];
    const prerequisites = prereqRes.data || [];
    const history = historyRes.error ? [] : historyRes.data || [];

    const resourcesByLesson = new Map();
    resources.forEach((r) => {
      if (!r.lesson_id) return;
      const list = resourcesByLesson.get(r.lesson_id) || [];
      list.push(r);
      resourcesByLesson.set(r.lesson_id, list);
    });

    const quizMap = new Map(quizzes.map((q) => [q.id, q]));
    const quizByLessonMap = new Map(quizzes.filter((q) => q.lesson_id).map((q) => [q.lesson_id, q]));
    const exerciseMap = new Map(exercises.map((e) => [e.id, e]));
    const exByLessonMap = new Map(exercises.filter((e) => e.lesson_id).map((e) => [e.lesson_id, e]));
    const projectMap = new Map(projects.map((p) => [p.id, p]));

    // Also resolve any quizzes/exercises/projects linked directly on lessons even if their course_id is null/different
    const missingQuizIds = lessons.map((l) => l.quiz_id).filter((qid) => qid && !quizMap.has(qid));
    const missingExIds = lessons.map((l) => l.exercise_id).filter((eid) => eid && !exerciseMap.has(eid));
    const missingProjIds = lessons.map((l) => l.project_id).filter((pid) => pid && !projectMap.has(pid));

    if (missingQuizIds.length > 0 || missingExIds.length > 0 || missingProjIds.length > 0) {
      const [extraQ, extraEx, extraProj] = await Promise.all([
        missingQuizIds.length > 0
          ? supabase.from('quizzes').select('id, lesson_id, title, passing_score, max_attempts, publication_status, questions:quiz_questions(id, marks)').in('id', missingQuizIds)
          : Promise.resolve({ data: [] }),
        missingExIds.length > 0
          ? supabase.from('practical_exercises').select('id, lesson_id, title, instructions, language, publication_status').in('id', missingExIds)
          : Promise.resolve({ data: [] }),
        missingProjIds.length > 0
          ? supabase.from('projects').select('id, title, instructions, deliverables, evaluation_type, publication_status, rubric:project_rubric_criteria(id)').in('id', missingProjIds)
          : Promise.resolve({ data: [] }),
      ]);
      (extraQ.data || []).forEach((q) => {
        quizMap.set(q.id, q);
        if (q.lesson_id) quizByLessonMap.set(q.lesson_id, q);
      });
      (extraEx.data || []).forEach((e) => {
        exerciseMap.set(e.id, e);
        if (e.lesson_id) exByLessonMap.set(e.lesson_id, e);
      });
      (extraProj.data || []).forEach((p) => projectMap.set(p.id, p));
    }

    const issues = [];
    const addIssue = (severity, category, title, message, fixSection, fixLessonId = null) => {
      issues.push({
        id: `${category}-${issues.length + 1}`,
        severity,
        category,
        title,
        message,
        fixSection,
        fixLessonId,
      });
    };

    // A. Course Information Checks
    if (!course.title?.trim()) addIssue('critical', 'courseInfo', 'Missing Course Title', 'Add a clear course title.', 'overview');
    if (!course.slug?.trim()) addIssue('critical', 'courseInfo', 'Missing Course Slug', 'Set a unique URL slug for the course.', 'overview');
    if (!course.short_description?.trim() && !course.full_description?.trim()) {
      addIssue('critical', 'courseInfo', 'Missing Course Description', 'Provide a short or full course description.', 'overview');
    }
    if (!course.category_id) addIssue('critical', 'courseInfo', 'Missing Category', 'Assign the course to a catalog category.', 'overview');
    if (!course.difficulty_level) addIssue('critical', 'courseInfo', 'Missing Difficulty Level', 'Select Beginner, Intermediate, or Advanced.', 'overview');
    if (!course.thumbnail_url?.trim()) addIssue('critical', 'courseInfo', 'Missing Thumbnail', 'Upload a course thumbnail image.', 'overview');
    if (!course.duration?.trim()) addIssue('warning', 'courseInfo', 'Missing Estimated Duration', 'Add an estimated completion duration for learners.', 'overview');
    if (course.access_type === 'paid' && (course.price === null || course.price === undefined || Number(course.price) <= 0)) {
      addIssue('critical', 'courseInfo', 'Invalid Paid Course Price', 'Paid courses must have a price greater than 0.', 'overview');
    }

    // B. Curriculum Checks
    if (modules.length === 0) {
      addIssue('critical', 'curriculum', 'No Modules Configured', 'Create at least one module in the curriculum.', 'curriculum');
    }
    if (lessons.length === 0) {
      addIssue('critical', 'curriculum', 'No Lessons Configured', 'Add at least one lesson inside your modules.', 'curriculum');
    }
    const lessonsByModule = new Map();
    lessons.forEach((l) => {
      const list = lessonsByModule.get(l.module_id) || [];
      list.push(l);
      lessonsByModule.set(l.module_id, list);
    });
    modules.forEach((m) => {
      if (!m.title?.trim()) addIssue('critical', 'curriculum', 'Untitled Module', 'One or more modules are missing a title.', 'curriculum');
      const mLessons = lessonsByModule.get(m.id) || [];
      if (mLessons.length === 0) {
        addIssue('warning', 'curriculum', `Empty Module: ${m.title || 'Untitled'}`, 'This module currently has no lessons.', 'curriculum');
      }
    });

    // C. Lesson Content & D. Resource Checks
    let lessonsWithoutContent = 0;
    let missingResources = 0;
    let unconfiguredAssessments = 0;
    let brokenReferences = 0;
    const linkVerification = [];

    lessons.forEach((lesson) => {
      const isReq = lesson.is_required !== false;
      const sev = isReq ? 'critical' : 'warning';
      const lResources = resourcesByLesson.get(lesson.id) || [];
      const type = lesson.lesson_type;

      if (!lesson.title?.trim()) {
        addIssue('critical', 'curriculum', 'Untitled Lesson', 'A lesson is missing its title.', 'curriculum');
      }

      if (type === 'video') {
        if (!lesson.video_url?.trim()) {
          lessonsWithoutContent += 1;
          addIssue(sev, 'lessonContent', `Missing Video: ${lesson.title}`, 'Video lesson has no video URL configured.', 'content', lesson.id);
        } else if (!isValidVideoUrl(lesson.video_url, lesson.video_provider)) {
          addIssue(sev, 'lessonContent', `Invalid Video URL: ${lesson.title}`, 'Video URL format does not match a valid http(s) URL or selected provider.', 'content', lesson.id);
        }
        if (!lesson.transcript_text?.trim()) {
          addIssue('warning', 'lessonContent', `Missing Transcript: ${lesson.title}`, 'Adding a transcript improves accessibility.', 'content', lesson.id);
        }
      } else if (type === 'reading') {
        const plain = String(lesson.rich_content || '').replace(/<[^>]+>/g, '').trim();
        if (!plain) {
          lessonsWithoutContent += 1;
          addIssue(sev, 'lessonContent', `Empty Reading Lesson: ${lesson.title}`, 'Reading lesson has no written content.', 'content', lesson.id);
        }
      } else if (type === 'pdf' || type === 'presentation') {
        if (lResources.length === 0) {
          missingResources += 1;
          lessonsWithoutContent += 1;
          addIssue(sev, 'resources', `Missing ${type.toUpperCase()} Resource: ${lesson.title}`, `Attach a ${type} file in Lesson Content Studio or Resource Library.`, 'content', lesson.id);
        } else {
          lResources.forEach((res) => {
            if (!res.storage_path && !res.external_url) {
              brokenReferences += 1;
              addIssue('critical', 'resources', `Broken Resource: ${res.title}`, 'Resource has neither a storage path nor an external URL.', 'resources', lesson.id);
            }
          });
        }
      } else if (type === 'external_link') {
        if (!lesson.external_url?.trim() || !isValidHttpUrl(lesson.external_url)) {
          brokenReferences += 1;
          addIssue(sev, 'resources', `Invalid External Link: ${lesson.title}`, 'External resource URL must start with http:// or https://.', 'content', lesson.id);
        } else {
          linkVerification.push({
            lessonId: lesson.id,
            title: lesson.title,
            url: lesson.external_url,
            status: 'external_unverified',
            note: 'Valid URL format (external sites are not fetched automatically to respect browser security).',
          });
        }
      } else if (type === 'quiz') {
        const quiz = (lesson.quiz_id ? quizMap.get(lesson.quiz_id) : null) || quizByLessonMap.get(lesson.id) || null;
        if (!quiz) {
          unconfiguredAssessments += 1;
          addIssue('warning', 'assessments', `Unlinked Quiz: ${lesson.title}`, 'Quiz lesson is not linked to a quiz yet (non-blocking).', 'assessments');
        } else if (!quiz.questions || quiz.questions.length === 0) {
          unconfiguredAssessments += 1;
          addIssue('warning', 'assessments', `Empty Quiz: ${quiz.title}`, 'Quiz has 0 questions configured.', 'assessments');
        }
      } else if (type === 'exercise') {
        const ex = (lesson.exercise_id ? exerciseMap.get(lesson.exercise_id) : null) || exByLessonMap.get(lesson.id) || null;
        if (!ex) {
          lessonsWithoutContent += 1;
          brokenReferences += 1;
          addIssue(sev, 'exercises', `Unlinked Exercise: ${lesson.title}`, 'Exercise lesson has no practical exercise linked.', 'exercises');
        } else if (!ex.instructions?.trim()) {
          addIssue(sev, 'exercises', `Missing Exercise Instructions: ${ex.title}`, 'Practical exercise needs instructions for learners.', 'exercises');
        }
      } else if (type === 'project') {
        const proj = lesson.project_id ? projectMap.get(lesson.project_id) : null;
        if (!proj) {
          lessonsWithoutContent += 1;
          brokenReferences += 1;
          addIssue(sev, 'projects', `Unlinked Project: ${lesson.title}`, 'Project lesson has no project assigned.', 'projects');
        }
      }
    });

    // E. Standalone / Course Assessment Checks
    quizzes.forEach((q) => {
      const qCount = q.questions?.length || 0;
      if (qCount === 0) {
        unconfiguredAssessments += 1;
        addIssue('warning', 'assessments', `Quiz Without Questions: ${q.title}`, 'Add questions or remove this unused quiz.', 'assessments');
      }
      if (q.passing_score != null && (q.passing_score < 1 || q.passing_score > 100)) {
        addIssue('critical', 'assessments', `Invalid Passing Score: ${q.title}`, 'Passing score must be between 1% and 100%.', 'assessments');
      }
    });

    // F. Project Checks
    let missingProjectInstructions = 0;
    projects.forEach((p) => {
      if (!p.instructions?.trim()) {
        missingProjectInstructions += 1;
        addIssue('critical', 'projects', `Missing Project Instructions: ${p.title}`, 'Add clear project instructions.', 'projects');
      }
      if (!p.deliverables || (Array.isArray(p.deliverables) && p.deliverables.length === 0)) {
        addIssue('warning', 'projects', `No Deliverables Listed: ${p.title}`, 'Specify expected project deliverables.', 'projects');
      }
      if (p.evaluation_type === 'rubric' && (!p.rubric || p.rubric.length === 0)) {
        addIssue('critical', 'projects', `Missing Rubric Criteria: ${p.title}`, 'Rubric-based evaluation requires at least one rubric criterion.', 'projects');
      }
    });

    // G. Learning Rules & Certification Checks
    const normalizedRules = normalizeCourseRules(course);
    const rulesValidation = validateCourseRules(normalizedRules, modules, prerequisites);
    rulesValidation.errors.forEach((err) => {
      addIssue('critical', 'learningRules', 'Invalid Learning Rule', err, 'access');
    });
    rulesValidation.warnings.forEach((w) => {
      addIssue('warning', 'learningRules', 'Learning Rule Warning', w, 'access');
    });

    const certEnabled =
      Boolean(course.certificate_available) && normalizedRules.certificate_rules.enabled !== false;

    if (certEnabled) {
      let tplQuery = supabase.from('certificate_templates').select('id').limit(1);
      if (course.certificate_template_id) {
        tplQuery = supabase
          .from('certificate_templates')
          .select('id')
          .eq('id', course.certificate_template_id)
          .limit(1);
      } else {
        tplQuery = supabase
          .from('certificate_templates')
          .select('id')
          .eq('is_default', true)
          .limit(1);
      }
      const { data: tplRows } = await tplQuery;
      if (!tplRows || tplRows.length === 0) {
        addIssue(
          'critical',
          'certificate',
          'Missing Certificate Template',
          'Select a valid certificate template or create a default template before publishing.',
          'certification'
        );
      }

      const certMinProg = Number(normalizedRules.certificate_rules.min_progress_percent ?? 100);
      if (Number.isNaN(certMinProg) || certMinProg < 1 || certMinProg > 100) {
        addIssue(
          'critical',
          'certificate',
          'Invalid Certificate Progress Threshold',
          'Minimum progress for certificate eligibility must be between 1% and 100%.',
          'certification'
        );
      }

      if (normalizedRules.completion_rules.require_quizzes_passed && quizzes.length === 0) {
        addIssue(
          'warning',
          'certificate',
          'Quiz Requirement Without Quizzes',
          'Quiz passing is required for certification, but this course has no quizzes yet.',
          'certification'
        );
      }

      const reqProj =
        Boolean(course.require_project_approval) ||
        Boolean(normalizedRules.certificate_rules.require_project_approval) ||
        Boolean(normalizedRules.completion_rules.require_projects_approved);
      const publishedProjects = projects.filter((p) => p.publication_status === 'published');
      if (reqProj && publishedProjects.length === 0) {
        addIssue(
          'warning',
          'certificate',
          'Project Approval Without Published Projects',
          'Project approval is required for certification, but no published projects exist.',
          'certification'
        );
      }
    }

    const criticalCount = issues.filter((i) => i.severity === 'critical').length;
    const warningCount = issues.filter((i) => i.severity === 'warning').length;
    const readiness =
      criticalCount > 0 ? 'blocked' : warningCount > 0 ? 'ready_with_warnings' : 'ready';

    const statusFor = (cat, hasItems = true) => {
      if (!hasItems) return 'not_applicable';
      const catIssues = issues.filter((i) => i.category === cat);
      if (catIssues.some((i) => i.severity === 'critical')) return 'failed';
      if (catIssues.some((i) => i.severity === 'warning')) return 'warning';
      return 'passed';
    };

    const categories = {
      courseInfo: statusFor('courseInfo', true),
      curriculum: statusFor('curriculum', true),
      lessonContent: statusFor('lessonContent', lessons.length > 0),
      resources: statusFor('resources', resources.length > 0 || lessons.some((l) => ['pdf', 'presentation', 'external_link'].includes(l.lesson_type))),
      assessments: statusFor('assessments', quizzes.length > 0 || lessons.some((l) => l.lesson_type === 'quiz')),
      exercises: statusFor('exercises', exercises.length > 0 || lessons.some((l) => l.lesson_type === 'exercise')),
      projects: statusFor('projects', projects.length > 0 || lessons.some((l) => l.lesson_type === 'project')),
      learningRules: statusFor('learningRules', true),
      certificate: certEnabled ? statusFor('certificate', true) : 'not_applicable',
      publishing: readiness === 'blocked' ? 'failed' : readiness === 'ready_with_warnings' ? 'warning' : 'passed',
    };

    const publishedLessons = lessons.filter((l) => l.publication_status === 'published').length;
    const draftLessons = lessons.length - publishedLessons;

    const summary = {
      totalModules: modules.length,
      totalLessons: lessons.length,
      publishedLessons,
      draftLessons,
      assessmentsCount: quizzes.length,
      exercisesCount: exercises.length,
      projectsCount: projects.length,
      lessonsWithoutContent,
      missingResources,
      unconfiguredAssessments,
      missingProjectInstructions,
      invalidRules: rulesValidation.errors.length,
      brokenReferences,
      criticalCount,
      warningCount,
    };

    const checklist = [
      {
        group: 'Course Information',
        items: [
          { label: 'Course title & unique slug configured', ok: Boolean(course.title?.trim() && course.slug?.trim()) },
          { label: 'Course description completed', ok: Boolean(course.short_description?.trim() || course.full_description?.trim()) },
          { label: 'Category & difficulty selected', ok: Boolean(course.category_id && course.difficulty_level) },
          { label: 'Thumbnail image uploaded', ok: Boolean(course.thumbnail_url?.trim()) },
        ],
      },
      {
        group: 'Curriculum & Content',
        items: [
          { label: 'At least one module & lesson created', ok: modules.length > 0 && lessons.length > 0 },
          { label: 'All required lessons have usable content', ok: lessonsWithoutContent === 0 },
          { label: 'No broken resource or lesson references', ok: brokenReferences === 0 },
        ],
      },
      {
        group: 'Assessments & Projects',
        items: [
          { label: 'All linked quizzes have valid questions', ok: unconfiguredAssessments === 0 },
          { label: 'Projects have instructions & valid rubrics', ok: missingProjectInstructions === 0 && categories.projects !== 'failed' },
        ],
      },
      {
        group: 'Learning Configuration',
        items: [
          { label: 'Enrollment, prerequisites & progression rules valid', ok: rulesValidation.valid },
          { label: 'Certificate eligibility rules valid', ok: categories.certificate !== 'failed' },
        ],
      },
    ];

    return {
      data: {
        course,
        modules,
        lessons,
        resources,
        quizzes,
        exercises,
        projects,
        prerequisites,
        history,
        readiness,
        categories,
        summary,
        issues,
        checklist,
        linkVerification,
      },
      error: null,
    };
  },

  async publishCourseValidated(courseId, action = 'published', notes = null, summary = {}) {
    const { data, error } = await supabase.rpc('publish_course_validated', {
      p_course_id: courseId,
      p_action: action,
      p_notes: notes,
      p_summary: summary,
    });

    if (error && (error.code === '42883' || String(error.message || '').includes('does not exist'))) {
      // Fallback if Phase 9 SQL hasn't been executed yet
      const nextStatus =
        action === 'restored' ? 'draft' : action;
      return courseBuilderService.setCourseStatus(courseId, nextStatus);
    }

    return { data, error };
  },

  async reviewCourseSubmission(courseId, reviewStatus, notes = null) {
    const { data, error } = await supabase.rpc('review_course_submission', {
      p_course_id: courseId,
      p_review_status: reviewStatus,
      p_notes: notes,
    });
    return { data, error };
  },
};
