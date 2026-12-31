import { supabase } from '../admin/services/supabase';

const MAX_RESOURCE_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_RESOURCE_EXT = new Set([
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'zip',
  'py',
  'js',
  'ts',
  'sql',
  'txt',
  'md',
  'csv',
  'json',
  'ipynb',
]);

export const lmsService = {
  async getLearningWorkspace(slug, userId, isAdmin = false) {
    let courseQuery = supabase
      .from('courses')
      .select('*, category:course_categories(id, name, slug)')
      .eq('slug', slug);

    if (!isAdmin) {
      courseQuery = courseQuery.eq('publication_status', 'published');
    }

    const { data: course, error: courseErr } = await courseQuery.maybeSingle();
    if (courseErr || !course) {
      return { data: null, error: courseErr || new Error('Course not found') };
    }

    const [enrollRes, modRes, progRes, bmRes, notesRes] = await Promise.all([
      userId
        ? supabase
            .from('student_enrollments')
            .select('*')
            .eq('user_id', userId)
            .or(`course_id.eq.${course.id},course_slug.eq.${course.slug}`)
            .neq('status', 'cancelled')
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from('course_modules')
        .select('*, lessons:course_lessons(*)')
        .eq('course_id', course.id)
        .order('display_order', { ascending: true }),
      userId
        ? supabase
            .from('student_lesson_progress')
            .select('*')
            .eq('user_id', userId)
            .eq('course_id', course.id)
        : Promise.resolve({ data: [] }),
      userId
        ? supabase
            .from('student_lesson_bookmarks')
            .select('lesson_id')
            .eq('user_id', userId)
            .eq('course_id', course.id)
        : Promise.resolve({ data: [] }),
      userId
        ? supabase
            .from('student_lesson_notes')
            .select('lesson_id, content, updated_at')
            .eq('user_id', userId)
            .eq('course_id', course.id)
        : Promise.resolve({ data: [] }),
    ]);

    const enrollment = enrollRes.data || null;
    const hasAccess = Boolean(isAdmin || enrollment);

    if (!isAdmin && course.visibility === 'private' && !hasAccess) {
      return { data: null, error: new Error('This course is private. Enrollment is required.') };
    }

    if (modRes.error) {
      console.warn('[lmsService.getLearningWorkspace] modules query error:', modRes.error);
    }

    const rawModules = (modRes.data || [])
      .filter(
        (mod) =>
          isAdmin ||
          ((mod.status || 'published') === 'published' && mod.availability_status !== 'hidden')
      )
      .map((mod) => ({
        ...mod,
        lessons: (mod.lessons || [])
          .filter((l) => isAdmin || (l.publication_status || 'published') === 'published')
          .sort((a, b) => (a.display_order || 0) - (b.display_order || 0)),
      }));

    // Safely enrich project metadata when project_id is present without failing the main query
    const projectIds = Array.from(
      new Set(rawModules.flatMap((m) => m.lessons.map((l) => l.project_id).filter(Boolean)))
    );
    let projectMap = new Map();
    if (projectIds.length > 0) {
      const { data: projRows } = await supabase
        .from('projects')
        .select('id, slug, title')
        .in('id', projectIds);
      projectMap = new Map((projRows || []).map((p) => [p.id, { slug: p.slug, title: p.title }]));
    }

    const modules = rawModules.map((mod) => ({
      ...mod,
      lessons: mod.lessons.map((l) => ({
        ...l,
        project: l.project_id ? projectMap.get(l.project_id) || null : null,
      })),
    }));

    // Fetch resources for visible lessons
    const lessonIds = modules.flatMap((m) => m.lessons.map((l) => l.id));
    let resourcesByLesson = {};
    if (lessonIds.length > 0 && hasAccess) {
      const { data: resData } = await supabase
        .from('lesson_resources')
        .select('*')
        .in('lesson_id', lessonIds)
        .order('display_order', { ascending: true });

      (resData || []).forEach((r) => {
        if (!resourcesByLesson[r.lesson_id]) resourcesByLesson[r.lesson_id] = [];
        resourcesByLesson[r.lesson_id].push(r);
      });
    }

    const progressMap = {};
    (progRes.data || []).forEach((p) => {
      progressMap[p.lesson_id] = p;
    });

    const bookmarkSet = new Set((bmRes.data || []).map((b) => b.lesson_id));
    const notesMap = {};
    (notesRes.data || []).forEach((n) => {
      notesMap[n.lesson_id] = n.content || '';
    });

    return {
      data: {
        course,
        enrollment,
        hasAccess,
        modules,
        progressMap,
        bookmarkSet,
        notesMap,
        resourcesByLesson,
      },
      error: null,
    };
  },

  async saveLessonProgress({
    courseId,
    lessonId,
    status = 'in_progress',
    progressPercent = 0,
    lastPositionSeconds = 0,
  }) {
    const { data, error } = await supabase.rpc('upsert_lesson_progress', {
      p_course_id: courseId,
      p_lesson_id: lessonId,
      p_status: status,
      p_progress_percent: Math.round(progressPercent),
      p_last_position_seconds: Math.round(lastPositionSeconds),
    });
    return { data, error };
  },

  async getResourceDownloadUrl(resource) {
    if (resource.storage_path) {
      const { data, error } = await supabase.storage
        .from('lesson-resources')
        .createSignedUrl(resource.storage_path, 300);
      if (error) return { url: null, error };
      return { url: data?.signedUrl || null, error: null };
    }
    return { url: resource.file_url, error: null };
  },

  async toggleBookmark({ userId, courseId, lessonId, isCurrentlyBookmarked }) {
    if (isCurrentlyBookmarked) {
      return supabase
        .from('student_lesson_bookmarks')
        .delete()
        .eq('user_id', userId)
        .eq('lesson_id', lessonId);
    }
    return supabase
      .from('student_lesson_bookmarks')
      .upsert([{ user_id: userId, course_id: courseId, lesson_id: lessonId }], {
        onConflict: 'user_id,lesson_id',
      });
  },

  async getBookmarkedLessons(userId) {
    if (!userId) return { data: [], error: null };
    const { data, error } = await supabase
      .from('student_lesson_bookmarks')
      .select(
        'id, created_at, lesson_id, course:courses(slug, title), lesson:course_lessons(id, title, lesson_type)'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return { data: [], error };
    return { data: data || [], error: null };
  },

  async saveLessonNote({ userId, courseId, lessonId, content }) {
    return supabase
      .from('student_lesson_notes')
      .upsert(
        [
          {
            user_id: userId,
            course_id: courseId,
            lesson_id: lessonId,
            content,
            updated_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'user_id,lesson_id' }
      )
      .select('*')
      .single();
  },

  async getQuizForStudent(quizId) {
    const { data, error } = await supabase.rpc('get_quiz_for_student', {
      p_quiz_id: quizId,
    });
    return { data, error };
  },

  async submitQuizAttempt(quizId, answersObj) {
    const { data, error } = await supabase.rpc('submit_quiz_attempt', {
      p_quiz_id: quizId,
      p_answers: answersObj,
    });
    return { data, error };
  },

  async getStudentLearningSummary(userId) {
    if (!userId) {
      return { completedLessonsCount: 0, recentLessons: [], recentAttempts: [] };
    }

    const [progRes, attRes] = await Promise.all([
      supabase
        .from('student_lesson_progress')
        .select(
          'id, status, completed_at, updated_at, lesson:course_lessons(id, title), course:courses(slug, title)'
        )
        .eq('user_id', userId)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(10),
      supabase
        .from('quiz_attempts')
        .select(
          'id, score_percent, passed, needs_review, submitted_at, quiz:quizzes(title, course:courses(slug, title))'
        )
        .eq('user_id', userId)
        .order('submitted_at', { ascending: false })
        .limit(5),
    ]);

    const completedRows = progRes.data || [];
    return {
      completedLessonsCount: completedRows.length,
      recentLessons: completedRows.slice(0, 5),
      recentAttempts: attRes.data || [],
    };
  },

  // ============================================================================
  // ADMIN LESSON RESOURCES & QUIZ MANAGEMENT
  // ============================================================================

  async adminGetLessonResources(lessonId) {
    const { data, error } = await supabase
      .from('lesson_resources')
      .select('*')
      .eq('lesson_id', lessonId)
      .order('display_order', { ascending: true });
    return { data: data || [], error };
  },

  async adminUploadResourceFile(lessonId, file) {
    if (!file) return { storagePath: null, fileSize: 0, error: new Error('No file selected') };
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_RESOURCE_EXT.has(ext)) {
      return {
        storagePath: null,
        fileSize: 0,
        error: new Error(`Unsupported file type ".${ext}".`),
      };
    }
    if (file.size > MAX_RESOURCE_BYTES) {
      return {
        storagePath: null,
        fileSize: 0,
        error: new Error('Resource file must be 25 MB or less.'),
      };
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${lessonId}/${Date.now()}-${cleanName}`;

    const { error: upErr } = await supabase.storage
      .from('lesson-resources')
      .upload(storagePath, file, { upsert: true });

    if (upErr) return { storagePath: null, fileSize: 0, error: upErr };
    return { storagePath, fileSize: file.size, error: null };
  },

  async adminSaveResource(payload) {
    return supabase.from('lesson_resources').insert([payload]).select('*').single();
  },

  async adminDeleteResource(resource) {
    if (resource.storage_path) {
      await supabase.storage.from('lesson-resources').remove([resource.storage_path]);
    }
    return supabase.from('lesson_resources').delete().eq('id', resource.id);
  },

  async adminGetQuizzes() {
    const { data, error } = await supabase
      .from('quizzes')
      .select('*, course:courses(id, title, slug)')
      .order('updated_at', { ascending: false });
    return { data: data || [], error };
  },

  async adminGetQuizDetail(quizId) {
    const [quizRes, qRes] = await Promise.all([
      supabase.from('quizzes').select('*, course:courses(id, title, slug)').eq('id', quizId).single(),
      supabase
        .from('quiz_questions')
        .select('*')
        .eq('quiz_id', quizId)
        .order('display_order', { ascending: true }),
    ]);
    return {
      quiz: quizRes.data || null,
      questions: qRes.data || [],
      error: quizRes.error || qRes.error,
    };
  },

  async adminSaveQuiz(payload, existingId = null) {
    if (existingId) {
      return supabase.from('quizzes').update(payload).eq('id', existingId).select('*').single();
    }
    return supabase.from('quizzes').insert([payload]).select('*').single();
  },

  async adminDeleteQuiz(quizId) {
    return supabase.from('quizzes').delete().eq('id', quizId);
  },

  async adminSaveQuestion(payload, existingId = null) {
    if (existingId) {
      return supabase
        .from('quiz_questions')
        .update(payload)
        .eq('id', existingId)
        .select('*')
        .single();
    }
    return supabase.from('quiz_questions').insert([payload]).select('*').single();
  },

  async adminDeleteQuestion(questionId) {
    return supabase.from('quiz_questions').delete().eq('id', questionId);
  },

  async adminGetQuizAttempts(quizId = null) {
    let query = supabase
      .from('quiz_attempts')
      .select(
        '*, quiz:quizzes(id, title, passing_score), student:profiles!quiz_attempts_user_id_fkey(id, full_name, email)'
      )
      .order('submitted_at', { ascending: false });

    if (quizId) query = query.eq('quiz_id', quizId);

    const { data, error } = await query;
    // Fallback without profile join if FK name differs
    if (error) {
      let fallback = supabase
        .from('quiz_attempts')
        .select('*, quiz:quizzes(id, title, passing_score)')
        .order('submitted_at', { ascending: false });
      if (quizId) fallback = fallback.eq('quiz_id', quizId);
      const res2 = await fallback;
      return { data: res2.data || [], error: res2.error };
    }
    return { data: data || [], error: null };
  },

  async adminGetAttemptAnswers(attemptId) {
    const { data, error } = await supabase
      .from('quiz_attempt_answers')
      .select('*, question:quiz_questions(*)')
      .eq('attempt_id', attemptId);
    return { data: data || [], error };
  },

  async adminGradeShortAnswer({ attemptId, questionId, isCorrect, pointsAwarded, reviewerNotes }) {
    return supabase.rpc('grade_quiz_answer', {
      p_attempt_id: attemptId,
      p_question_id: questionId,
      p_is_correct: isCorrect,
      p_points_awarded: Number(pointsAwarded || 0),
      p_reviewer_notes: reviewerNotes || '',
    });
  },
};
