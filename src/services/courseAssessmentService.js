import { supabase } from '../admin/services/supabase';

export const ASSESSMENT_TYPES = [
  { value: 'lesson_quiz', label: 'Lesson Quiz' },
  { value: 'module_assessment', label: 'Module Assessment' },
  { value: 'final_assessment', label: 'Course Final Assessment' },
  { value: 'practice_quiz', label: 'Practice Quiz' },
  { value: 'graded_assessment', label: 'Graded Assessment' },
];

export const QUESTION_TYPES = [
  { value: 'single_choice', label: 'Multiple Choice (Single Answer)' },
  { value: 'multiple_choice', label: 'Multiple Select (Multiple Answers)' },
  { value: 'true_false', label: 'True / False' },
  { value: 'short_answer', label: 'Short Answer' },
  { value: 'long_answer', label: 'Long Answer / Essay' },
  { value: 'fill_blanks', label: 'Fill in the Blanks' },
  { value: 'matching', label: 'Matching' },
  { value: 'ordering', label: 'Ordering / Sequence' },
  { value: 'image_based', label: 'Image-Based Question' },
  { value: 'code_written', label: 'Code-Based (Manual Review)' },
];

export const courseAssessmentService = {
  // ==========================================================================
  // DASHBOARD & ANALYTICS
  // ==========================================================================
  async getAssessmentDashboardData({
    search = '',
    courseId = '',
    status = '',
    assessmentType = '',
  } = {}) {
    const [quizRes, qCountRes, attRes] = await Promise.all([
      supabase
        .from('quizzes')
        .select('*, course:courses(id, title, slug)')
        .order('updated_at', { ascending: false }),
      supabase.from('quiz_questions').select('id, quiz_id'),
      supabase.from('quiz_attempts').select('id, quiz_id, score_percent, passed, needs_review'),
    ]);

    if (quizRes.error) {
      return {
        assessments: [],
        stats: {
          totalAssessments: 0,
          published: 0,
          drafts: 0,
          totalQuestions: 0,
          totalAttempts: 0,
          averageScore: 0,
          awaitingGrading: 0,
        },
        error: quizRes.error,
      };
    }

    const allQuizzes = quizRes.data || [];
    const allQuestions = qCountRes.data || [];
    const allAttempts = attRes.data || [];

    const qCountByQuiz = new Map();
    for (const q of allQuestions) {
      if (q.quiz_id) qCountByQuiz.set(q.quiz_id, (qCountByQuiz.get(q.quiz_id) || 0) + 1);
    }

    const attCountByQuiz = new Map();
    for (const a of allAttempts) {
      attCountByQuiz.set(a.quiz_id, (attCountByQuiz.get(a.quiz_id) || 0) + 1);
    }

    const avgScore =
      allAttempts.length > 0
        ? Math.round(
            (allAttempts.reduce((acc, a) => acc + Number(a.score_percent || 0), 0) /
              allAttempts.length) *
              10
          ) / 10
        : 0;

    const stats = {
      totalAssessments: allQuizzes.length,
      published: allQuizzes.filter((q) => q.publication_status === 'published' || q.is_published)
        .length,
      drafts: allQuizzes.filter((q) => q.publication_status !== 'published' && !q.is_published)
        .length,
      totalQuestions: allQuestions.length,
      totalAttempts: allAttempts.length,
      averageScore: avgScore,
      awaitingGrading: allAttempts.filter((a) => a.needs_review).length,
    };

    let filtered = allQuizzes.map((q) => ({
      ...q,
      question_count: qCountByQuiz.get(q.id) || 0,
      attempt_count: attCountByQuiz.get(q.id) || 0,
    }));

    if (courseId) filtered = filtered.filter((q) => q.course_id === courseId);
    if (status) {
      filtered = filtered.filter(
        (q) => (q.publication_status || (q.is_published ? 'published' : 'draft')) === status
      );
    }
    if (assessmentType) {
      filtered = filtered.filter((q) => (q.assessment_type || 'lesson_quiz') === assessmentType);
    }
    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      filtered = filtered.filter(
        (q) =>
          (q.title || '').toLowerCase().includes(term) ||
          (q.description || '').toLowerCase().includes(term)
      );
    }

    return { assessments: filtered, stats, error: null };
  },

  async getAssessmentAnalytics(quizId) {
    const [attRes, ansRes, qRes] = await Promise.all([
      supabase.from('quiz_attempts').select('*').eq('quiz_id', quizId),
      supabase
        .from('quiz_attempt_answers')
        .select('question_id, is_correct, attempt:quiz_attempts!inner(quiz_id)')
        .eq('attempt.quiz_id', quizId),
      supabase
        .from('quiz_questions')
        .select('id, question_text, question_type, points')
        .eq('quiz_id', quizId)
        .order('display_order', { ascending: true }),
    ]);

    const attempts = attRes.data || [];
    const answers = ansRes.data || [];
    const questions = qRes.data || [];

    const totalAttempts = attempts.length;
    const completed = attempts.filter((a) => !a.needs_review);
    const passedCount = completed.filter((a) => a.passed).length;
    const scores = completed.map((a) => Number(a.score_percent || 0));

    const questionStats = questions.map((q) => {
      const qAns = answers.filter((a) => a.question_id === q.id && a.is_correct !== null);
      const correctCount = qAns.filter((a) => a.is_correct === true).length;
      const rate = qAns.length > 0 ? Math.round((correctCount / qAns.length) * 100) : null;
      return {
        ...q,
        responses: qAns.length,
        correctRate: rate,
        highFailure: rate !== null && rate < 40,
      };
    });

    return {
      totalAttempts,
      completedCount: completed.length,
      averageScore:
        scores.length > 0
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
          : 0,
      passRate: completed.length > 0 ? Math.round((passedCount / completed.length) * 100) : 0,
      failureRate:
        completed.length > 0
          ? Math.round(((completed.length - passedCount) / completed.length) * 100)
          : 0,
      highestScore: scores.length > 0 ? Math.max(...scores) : 0,
      lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
      questionStats,
    };
  },

  // ==========================================================================
  // ASSESSMENT CRUD & LIFECYCLE
  // ==========================================================================
  async getAssessmentDetail(quizId) {
    const [quizRes, qRes] = await Promise.all([
      supabase
        .from('quizzes')
        .select('*, course:courses(id, title, slug)')
        .eq('id', quizId)
        .single(),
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

  async saveAssessment(payload, existingId = null) {
    const isPub = payload.publication_status === 'published' || Boolean(payload.is_published);
    const cleanPayload = {
      ...payload,
      is_published: isPub,
      publication_status: payload.publication_status || (isPub ? 'published' : 'draft'),
      updated_at: new Date().toISOString(),
    };

    if (existingId) {
      return supabase
        .from('quizzes')
        .update(cleanPayload)
        .eq('id', existingId)
        .select('*, course:courses(id, title, slug)')
        .single();
    }
    return supabase
      .from('quizzes')
      .insert([cleanPayload])
      .select('*, course:courses(id, title, slug)')
      .single();
  },

  async duplicateAssessment(quizId) {
    const { quiz, questions, error } = await this.getAssessmentDetail(quizId);
    if (error || !quiz) return { data: null, error: error || new Error('Assessment not found.') };

    const copyQuiz = {
      course_id: quiz.course_id || null,
      module_id: quiz.module_id || null,
      lesson_id: null,
      title: `${quiz.title} (Copy)`,
      description: quiz.description || '',
      instructions: quiz.instructions || '',
      assessment_type: quiz.assessment_type || 'lesson_quiz',
      estimated_duration_minutes: quiz.estimated_duration_minutes || null,
      passing_score: quiz.passing_score ?? 70,
      max_attempts: quiz.max_attempts ?? 3,
      time_limit_minutes: quiz.time_limit_minutes || null,
      time_limit_seconds: quiz.time_limit_seconds || null,
      randomize_questions: Boolean(quiz.randomize_questions),
      randomize_answers: Boolean(quiz.randomize_answers),
      result_visibility: quiz.result_visibility || 'immediate',
      answer_visibility: quiz.answer_visibility || 'after_submission',
      show_correct_answers: Boolean(quiz.show_correct_answers),
      is_published: false,
      publication_status: 'draft',
    };

    const { data: created, error: cErr } = await supabase
      .from('quizzes')
      .insert([copyQuiz])
      .select('*')
      .single();

    if (cErr || !created) return { data: null, error: cErr };

    if (questions.length > 0) {
      const copies = questions.map((q, idx) => ({
        quiz_id: created.id,
        course_id: q.course_id || created.course_id || null,
        question_type: q.question_type,
        question_text: q.question_text,
        instructions: q.instructions || '',
        options: q.options || [],
        correct_answer: q.correct_answer,
        explanation: q.explanation || '',
        feedback_correct: q.feedback_correct || '',
        feedback_incorrect: q.feedback_incorrect || '',
        difficulty: q.difficulty || 'medium',
        tags: q.tags || [],
        question_config: q.question_config || {},
        partial_credit_enabled: Boolean(q.partial_credit_enabled),
        negative_marking: q.negative_marking || 0,
        points: q.points || 1,
        display_order: idx + 1,
        is_bank_question: false,
        source_question_id: q.source_question_id || q.id,
      }));
      await supabase.from('quiz_questions').insert(copies);
    }

    return { data: created, error: null };
  },

  async setAssessmentStatus(quizId, nextStatus) {
    const patch = {
      publication_status: nextStatus,
      is_published: nextStatus === 'published',
      archived_at: nextStatus === 'archived' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    };
    return supabase.from('quizzes').update(patch).eq('id', quizId).select('*').single();
  },

  async safeDeleteAssessment(quizId) {
    const { count } = await supabase
      .from('quiz_attempts')
      .select('id', { count: 'exact', head: true })
      .eq('quiz_id', quizId);

    if ((count || 0) > 0) {
      return {
        blocked: true,
        error: new Error(
          `Cannot delete this assessment because ${count} student attempt(s) exist. Archive it instead to preserve attempt history.`
        ),
      };
    }
    const { error } = await supabase.from('quizzes').delete().eq('id', quizId);
    return { blocked: false, error };
  },

  // ==========================================================================
  // QUESTIONS & QUESTION BANK
  // ==========================================================================
  async saveQuestion(payload, existingId = null) {
    const clean = {
      ...payload,
      updated_at: new Date().toISOString(),
    };
    if (existingId) {
      return supabase.from('quiz_questions').update(clean).eq('id', existingId).select('*').single();
    }
    return supabase.from('quiz_questions').insert([clean]).select('*').single();
  },

  async deleteQuestion(questionId) {
    return supabase.from('quiz_questions').delete().eq('id', questionId);
  },

  async reorderQuestions(quizId, orderedIds) {
    return supabase.rpc('reorder_quiz_questions', {
      p_quiz_id: quizId,
      p_ordered_question_ids: orderedIds,
    });
  },

  async getQuestionBank({ search = '', questionType = '', difficulty = '', courseId = '' } = {}) {
    let query = supabase
      .from('quiz_questions')
      .select('*, course:courses(id, title)')
      .eq('is_bank_question', true)
      .eq('bank_status', 'active')
      .order('updated_at', { ascending: false });

    if (questionType) query = query.eq('question_type', questionType);
    if (difficulty) query = query.eq('difficulty', difficulty);
    if (courseId) query = query.eq('course_id', courseId);

    const { data, error } = await query;
    if (error) return { data: [], error };

    let list = data || [];
    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      list = list.filter(
        (q) =>
          (q.question_text || '').toLowerCase().includes(term) ||
          (Array.isArray(q.tags) && q.tags.some((t) => String(t).toLowerCase().includes(term)))
      );
    }
    return { data: list, error: null };
  },

  async addBankQuestionToAssessment(bankQuestion, quizId, displayOrder = 1) {
    // Creates an independent assessment-scoped snapshot linked via source_question_id
    // so editing the bank question never alters historical attempts.
    const payload = {
      quiz_id: quizId,
      course_id: bankQuestion.course_id || null,
      question_type: bankQuestion.question_type,
      question_text: bankQuestion.question_text,
      instructions: bankQuestion.instructions || '',
      options: bankQuestion.options || [],
      correct_answer: bankQuestion.correct_answer,
      explanation: bankQuestion.explanation || '',
      feedback_correct: bankQuestion.feedback_correct || '',
      feedback_incorrect: bankQuestion.feedback_incorrect || '',
      difficulty: bankQuestion.difficulty || 'medium',
      tags: bankQuestion.tags || [],
      question_config: bankQuestion.question_config || {},
      partial_credit_enabled: Boolean(bankQuestion.partial_credit_enabled),
      negative_marking: bankQuestion.negative_marking || 0,
      points: bankQuestion.points || 1,
      display_order: displayOrder,
      is_bank_question: false,
      source_question_id: bankQuestion.id,
    };
    return supabase.from('quiz_questions').insert([payload]).select('*').single();
  },

  // ==========================================================================
  // ATTEMPTS & MANUAL GRADING
  // ==========================================================================
  async getAttempts({ quizId = '', search = '', status = '' } = {}) {
    let query = supabase
      .from('quiz_attempts')
      .select('*, quiz:quizzes(id, title, passing_score), student:profiles(full_name, email)')
      .order('submitted_at', { ascending: false })
      .limit(150);

    if (quizId) query = query.eq('quiz_id', quizId);
    if (status === 'pending') query = query.eq('needs_review', true);
    else if (status === 'passed') query = query.eq('passed', true);
    else if (status === 'failed') query = query.eq('passed', false).eq('needs_review', false);

    const { data, error } = await query;
    if (error) return { data: [], error };

    let rows = data || [];
    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          (r.student?.full_name || '').toLowerCase().includes(term) ||
          (r.student?.email || '').toLowerCase().includes(term) ||
          (r.quiz?.title || '').toLowerCase().includes(term)
      );
    }
    return { data: rows, error: null };
  },

  async getAttemptAnswers(attemptId) {
    return supabase
      .from('quiz_attempt_answers')
      .select('*, question:quiz_questions(*)')
      .eq('attempt_id', attemptId);
  },

  async gradeAnswer({ attemptId, questionId, isCorrect, pointsAwarded, reviewerNotes }) {
    return supabase.rpc('grade_quiz_answer', {
      p_attempt_id: attemptId,
      p_question_id: questionId,
      p_is_correct: isCorrect,
      p_points_awarded: pointsAwarded,
      p_reviewer_notes: reviewerNotes || '',
    });
  },

  async releaseAttemptResults(attemptId) {
    return supabase
      .from('quiz_attempts')
      .update({ results_released: true })
      .eq('id', attemptId)
      .select('*')
      .single();
  },
};
