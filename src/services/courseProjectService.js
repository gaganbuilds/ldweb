import { supabase } from '../admin/services/supabase';
import { toCourseSlug } from './courseBuilderService';

export const PROJECT_TYPES = [
  { value: 'guided', label: 'Individual / Guided Project' },
  { value: 'capstone', label: 'Capstone Project' },
  { value: 'case_study', label: 'Case Study' },
  { value: 'research', label: 'Research Assignment' },
  { value: 'portfolio', label: 'Portfolio Assignment' },
  { value: 'design', label: 'Design Assignment' },
  { value: 'written', label: 'Written Assignment' },
  { value: 'practical', label: 'Practical Implementation' },
  { value: 'coding_assignment', label: 'Coding Project (Review Only)' },
  { value: 'file_based', label: 'File-Based Assignment' },
];

export const courseProjectService = {
  async getProjectDashboardData({ search = '', courseId = '', status = '', projectType = '', sortBy = 'updated' } = {}) {
    const [projRes, subRes] = await Promise.all([
      supabase
        .from('projects')
        .select('*, course:courses(id, title, slug)')
        .order('updated_at', { ascending: false }),
      supabase
        .from('project_submissions')
        .select('id, project_id, status'),
    ]);

    if (projRes.error) {
      return {
        projects: [],
        stats: {
          totalProjects: 0,
          published: 0,
          drafts: 0,
          archived: 0,
          totalSubmissions: 0,
          pending: 0,
          underReview: 0,
          approved: 0,
          needsRevision: 0,
        },
        error: projRes.error,
      };
    }

    const allProj = projRes.data || [];
    const allSubs = subRes.data || [];

    const subCountMap = new Map();
    for (const s of allSubs) {
      if (s.status !== 'draft') {
        subCountMap.set(s.project_id, (subCountMap.get(s.project_id) || 0) + 1);
      }
    }

    const stats = {
      totalProjects: allProj.length,
      published: allProj.filter((p) => p.publication_status === 'published').length,
      drafts: allProj.filter((p) => p.publication_status === 'draft').length,
      archived: allProj.filter((p) => p.publication_status === 'archived').length,
      totalSubmissions: allSubs.filter((s) => s.status !== 'draft').length,
      pending: allSubs.filter((s) => s.status === 'submitted').length,
      underReview: allSubs.filter((s) => s.status === 'under_review').length,
      approved: allSubs.filter((s) => s.status === 'approved').length,
      needsRevision: allSubs.filter((s) => s.status === 'needs_revision').length,
    };

    let filtered = allProj.map((p) => ({
      ...p,
      submission_count: subCountMap.get(p.id) || 0,
    }));

    if (courseId) filtered = filtered.filter((p) => p.course_id === courseId);
    if (status) filtered = filtered.filter((p) => p.publication_status === status);
    if (projectType) filtered = filtered.filter((p) => p.project_type === projectType);
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (p) =>
          (p.title || '').toLowerCase().includes(q) ||
          (p.slug || '').toLowerCase().includes(q)
      );
    }

    if (sortBy === 'name') filtered.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    else if (sortBy === 'submissions') filtered.sort((a, b) => b.submission_count - a.submission_count);
    else if (sortBy === 'created') filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    else filtered.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

    return { projects: filtered, stats, error: null };
  },

  async getProjectDetail(projectId) {
    const [projRes, rubRes] = await Promise.all([
      supabase.from('projects').select('*, course:courses(id, title, slug)').eq('id', projectId).single(),
      supabase
        .from('project_rubric_criteria')
        .select('*')
        .eq('project_id', projectId)
        .order('display_order', { ascending: true }),
    ]);

    return {
      project: projRes.data || null,
      rubric: rubRes.data || [],
      error: projRes.error,
    };
  },

  async saveProject(payload, existingId = null) {
    const clean = {
      ...payload,
      updated_at: new Date().toISOString(),
    };
    if (existingId) {
      return supabase.from('projects').update(clean).eq('id', existingId).select('*').single();
    }
    return supabase.from('projects').insert([clean]).select('*').single();
  },

  async duplicateProject(projectId) {
    const { project, rubric, error } = await this.getProjectDetail(projectId);
    if (error || !project) return { data: null, error: error || new Error('Project not found.') };

    const slugBase = `${toCourseSlug(project.slug || project.title)}-copy`;
    const uniqueSlug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

    const copyPayload = {
      course_id: project.course_id || null,
      module_id: project.module_id || null,
      lesson_id: null,
      title: `${project.title} (Copy)`,
      slug: uniqueSlug,
      short_description: project.short_description || '',
      problem_statement: project.problem_statement || '',
      learning_objectives: project.learning_objectives || [],
      skills_evaluated: project.skills_evaluated || [],
      technologies_required: project.technologies_required || [],
      difficulty_level: project.difficulty_level || 'Beginner',
      project_type: project.project_type || 'guided',
      instructions: project.instructions || '',
      instructions_rich: project.instructions_rich || '',
      requirements: project.requirements || [],
      deliverables: project.deliverables || [],
      milestones: project.milestones || [],
      submission_config: project.submission_config || {},
      evaluation_config: project.evaluation_config || {},
      max_attempts: project.max_attempts ?? 3,
      allow_resubmission: Boolean(project.allow_resubmission),
      late_submission_policy: project.late_submission_policy || 'allow_with_note',
      estimated_hours: project.estimated_hours || null,
      is_mandatory_for_certificate: Boolean(project.is_mandatory_for_certificate),
      publication_status: 'draft',
    };

    const { data: created, error: cErr } = await supabase
      .from('projects')
      .insert([copyPayload])
      .select('*')
      .single();

    if (cErr || !created) return { data: null, error: cErr };

    if (rubric.length > 0) {
      await supabase.from('project_rubric_criteria').insert(
        rubric.map((r, idx) => ({
          project_id: created.id,
          criterion_name: r.criterion_name,
          description: r.description || '',
          max_score: r.max_score || 20,
          weight_percent: r.weight_percent || 0,
          performance_levels: r.performance_levels || [],
          evaluation_instructions: r.evaluation_instructions || '',
          display_order: idx + 1,
        }))
      );
    }

    return { data: created, error: null };
  },

  async setProjectStatus(projectId, status) {
    return supabase
      .from('projects')
      .update({
        publication_status: status,
        archived_at: status === 'archived' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', projectId)
      .select('*')
      .single();
  },

  async safeDeleteProject(projectId) {
    const { count } = await supabase
      .from('project_submissions')
      .select('id', { count: 'exact', head: true })
      .eq('project_id', projectId);

    if ((count || 0) > 0) {
      return {
        blocked: true,
        error: new Error(
          `Cannot permanently delete this project because ${count} student submission(s) exist. Archive it instead.`
        ),
      };
    }

    const { error } = await supabase.from('projects').delete().eq('id', projectId);
    return { blocked: false, error };
  },

  async saveRubricCriterion(payload, existingId = null) {
    if (existingId) {
      return supabase
        .from('project_rubric_criteria')
        .update(payload)
        .eq('id', existingId)
        .select('*')
        .single();
    }
    return supabase.from('project_rubric_criteria').insert([payload]).select('*').single();
  },

  async deleteRubricCriterion(id) {
    return supabase.from('project_rubric_criteria').delete().eq('id', id);
  },

  async evaluateSubmission({
    submissionId,
    decision,
    scores,
    studentFeedback,
    privateNotes,
    structuredFeedback,
  }) {
    return supabase.rpc('evaluate_project_submission', {
      p_submission_id: submissionId,
      p_decision: decision,
      p_scores: scores,
      p_student_feedback: studentFeedback || '',
      p_private_notes: privateNotes || '',
      p_structured_feedback: structuredFeedback || {},
    });
  },
};
