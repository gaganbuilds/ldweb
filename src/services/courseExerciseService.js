import { supabase } from '../admin/services/supabase';

export const EXERCISE_TYPES = [
  { value: 'coding', label: 'Coding Exercise' },
  { value: 'frontend_preview', label: 'Frontend Live Preview (HTML/CSS/JS)' },
  { value: 'sql', label: 'SQL Query Exercise' },
  { value: 'debugging', label: 'Debugging Exercise' },
  { value: 'multi_step', label: 'Multi-Step Guided Exercise' },
  { value: 'text', label: 'Text-Based Written Exercise' },
  { value: 'output_prediction', label: 'Output Prediction' },
  { value: 'terminal', label: 'Terminal / CLI Task' },
];

export const EXERCISE_LANGUAGES = [
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'html_css_js', label: 'HTML / CSS / JS' },
  { value: 'sql', label: 'SQL' },
  { value: 'java', label: 'Java' },
  { value: 'c', label: 'C' },
  { value: 'cpp', label: 'C++' },
  { value: 'bash', label: 'Bash / CLI' },
];

export const courseExerciseService = {
  // ==========================================================================
  // ADMIN DASHBOARD & ANALYTICS
  // ==========================================================================
  async getExerciseDashboardData({ search = '', courseId = '', status = '', exerciseType = '' } = {}) {
    const [exRes, subRes] = await Promise.all([
      supabase
        .from('practical_exercises')
        .select('*, course:courses(id, title, slug)')
        .order('updated_at', { ascending: false }),
      supabase
        .from('exercise_submissions')
        .select('id, exercise_id, execution_status, evaluation_status, marks_awarded, is_draft')
        .eq('is_draft', false),
    ]);

    if (exRes.error) {
      return {
        exercises: [],
        stats: {
          totalExercises: 0,
          published: 0,
          drafts: 0,
          totalSubmissions: 0,
          completedExercises: 0,
          awaitingEvaluation: 0,
        },
        error: exRes.error,
      };
    }

    const allEx = exRes.data || [];
    const allSubs = subRes.data || [];

    const subCountMap = new Map();
    for (const s of allSubs) {
      subCountMap.set(s.exercise_id, (subCountMap.get(s.exercise_id) || 0) + 1);
    }

    const stats = {
      totalExercises: allEx.length,
      published: allEx.filter((e) => e.publication_status === 'published').length,
      drafts: allEx.filter((e) => e.publication_status === 'draft').length,
      totalSubmissions: allSubs.length,
      completedExercises: allSubs.filter(
        (s) => s.evaluation_status === 'approved' || s.execution_status === 'passed'
      ).length,
      awaitingEvaluation: allSubs.filter((s) => s.evaluation_status === 'pending').length,
    };

    let filtered = allEx.map((e) => ({
      ...e,
      submission_count: subCountMap.get(e.id) || 0,
    }));

    if (courseId) filtered = filtered.filter((e) => e.course_id === courseId);
    if (status) filtered = filtered.filter((e) => e.publication_status === status);
    if (exerciseType) filtered = filtered.filter((e) => e.exercise_type === exerciseType);
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (e) =>
          (e.title || '').toLowerCase().includes(q) ||
          (e.short_description || '').toLowerCase().includes(q)
      );
    }

    return { exercises: filtered, stats, error: null };
  },

  async getExerciseDetail(exerciseId) {
    const [exRes, tcRes, hintRes] = await Promise.all([
      supabase
        .from('practical_exercises')
        .select('*, course:courses(id, title, slug)')
        .eq('id', exerciseId)
        .single(),
      supabase
        .from('exercise_test_cases')
        .select('*')
        .eq('exercise_id', exerciseId)
        .order('display_order', { ascending: true }),
      supabase
        .from('exercise_hints')
        .select('*')
        .eq('exercise_id', exerciseId)
        .order('display_order', { ascending: true }),
    ]);

    return {
      exercise: exRes.data || null,
      testCases: tcRes.data || [],
      hints: hintRes.data || [],
      error: exRes.error,
    };
  },

  async saveExercise(payload, existingId = null) {
    const clean = {
      ...payload,
      updated_at: new Date().toISOString(),
    };
    if (existingId) {
      return supabase
        .from('practical_exercises')
        .update(clean)
        .eq('id', existingId)
        .select('*, course:courses(id, title, slug)')
        .single();
    }
    return supabase
      .from('practical_exercises')
      .insert([clean])
      .select('*, course:courses(id, title, slug)')
      .single();
  },

  async duplicateExercise(exerciseId) {
    const { exercise, testCases, hints, error } = await this.getExerciseDetail(exerciseId);
    if (error || !exercise) return { data: null, error: error || new Error('Exercise not found.') };

    const copyPayload = {
      course_id: exercise.course_id || null,
      module_id: exercise.module_id || null,
      lesson_id: null,
      title: `${exercise.title} (Copy)`,
      short_description: exercise.short_description || '',
      problem_statement: exercise.problem_statement || '',
      instructions: exercise.instructions || '',
      exercise_type: exercise.exercise_type,
      programming_language: exercise.programming_language,
      difficulty: exercise.difficulty,
      estimated_duration: exercise.estimated_duration || null,
      learning_objectives: exercise.learning_objectives || [],
      starter_code: exercise.starter_code || '',
      expected_solution: exercise.expected_solution || '',
      steps: exercise.steps || [],
      max_marks: exercise.max_marks ?? 10,
      passing_marks: exercise.passing_marks ?? 6,
      max_attempts: exercise.max_attempts ?? 5,
      time_limit_seconds: exercise.time_limit_seconds || null,
      hints_enabled: Boolean(exercise.hints_enabled),
      reveal_solution_after_completion: Boolean(exercise.reveal_solution_after_completion),
      is_mandatory: Boolean(exercise.is_mandatory),
      contributes_to_progress: Boolean(exercise.contributes_to_progress),
      execution_provider: exercise.execution_provider || 'judge0',
      publication_status: 'draft',
    };

    const { data: created, error: cErr } = await supabase
      .from('practical_exercises')
      .insert([copyPayload])
      .select('*')
      .single();

    if (cErr || !created) return { data: null, error: cErr };

    if (testCases.length > 0) {
      await supabase.from('exercise_test_cases').insert(
        testCases.map((tc, i) => ({
          exercise_id: created.id,
          title: tc.title,
          description: tc.description || '',
          input_data: tc.input_data || '',
          expected_output: tc.expected_output,
          marks: tc.marks || 1,
          visibility: tc.visibility || 'public',
          timeout_seconds: tc.timeout_seconds || 5,
          match_mode: tc.match_mode || 'trimmed',
          display_order: i + 1,
        }))
      );
    }

    if (hints.length > 0) {
      await supabase.from('exercise_hints').insert(
        hints.map((h, i) => ({
          exercise_id: created.id,
          title: h.title,
          content: h.content,
          penalty_marks: h.penalty_marks || 0,
          display_order: i + 1,
        }))
      );
    }

    return { data: created, error: null };
  },

  async safeDeleteExercise(exerciseId) {
    const { count } = await supabase
      .from('exercise_submissions')
      .select('id', { count: 'exact', head: true })
      .eq('exercise_id', exerciseId)
      .eq('is_draft', false);

    if ((count || 0) > 0) {
      return {
        blocked: true,
        error: new Error(
          `Cannot delete this exercise because ${count} student submission(s) exist. Archive it instead.`
        ),
      };
    }

    const { error } = await supabase.from('practical_exercises').delete().eq('id', exerciseId);
    return { blocked: false, error };
  },

  // Test Cases & Hints
  async saveTestCase(payload, existingId = null) {
    if (existingId) {
      return supabase.from('exercise_test_cases').update(payload).eq('id', existingId).select('*').single();
    }
    return supabase.from('exercise_test_cases').insert([payload]).select('*').single();
  },

  async deleteTestCase(id) {
    return supabase.from('exercise_test_cases').delete().eq('id', id);
  },

  async saveHint(payload, existingId = null) {
    if (existingId) {
      return supabase.from('exercise_hints').update(payload).eq('id', existingId).select('*').single();
    }
    return supabase.from('exercise_hints').insert([payload]).select('*').single();
  },

  async deleteHint(id) {
    return supabase.from('exercise_hints').delete().eq('id', id);
  },

  // Admin Submissions & Evaluation
  async getExerciseSubmissions(exerciseId) {
    return supabase
      .from('exercise_submissions')
      .select('*, student:profiles(full_name, email)')
      .eq('exercise_id', exerciseId)
      .eq('is_draft', false)
      .order('submitted_at', { ascending: false });
  },

  async gradeSubmission({ submissionId, decision, marksAwarded, feedback }) {
    return supabase.rpc('grade_exercise_submission', {
      p_submission_id: submissionId,
      p_decision: decision,
      p_marks_awarded: marksAwarded,
      p_feedback: feedback || '',
    });
  },

  // ==========================================================================
  // STUDENT EXERCISE WORKSPACE OPERATIONS
  // ==========================================================================
  async getExerciseForStudent(exerciseId) {
    return supabase.rpc('get_exercise_for_student', { p_exercise_id: exerciseId });
  },

  async revealHint(hintId) {
    return supabase.rpc('reveal_exercise_hint', { p_hint_id: hintId });
  },

  async saveDraft({ exerciseId, code = '', text = '', stepProgress = [] }) {
    return supabase.rpc('save_exercise_draft', {
      p_exercise_id: exerciseId,
      p_code: code,
      p_text: text,
      p_step_progress: stepProgress,
    });
  },

  async submitNonCodeExercise({ exerciseId, code = '', text = '', stepProgress = [] }) {
    return supabase.rpc('submit_non_code_exercise', {
      p_exercise_id: exerciseId,
      p_code: code,
      p_text: text,
      p_step_progress: stepProgress,
    });
  },

  async executeIsolatedCode({ exerciseId, code, mode = 'run' }) {
    const { data, error } = await supabase.functions.invoke('execute-exercise', {
      body: { exerciseId, code, mode },
    });
    return { data, error };
  },
};
