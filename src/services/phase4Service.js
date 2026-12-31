import { supabase } from '../admin/services/supabase';
import {
  generateCertificatePdfBlob,
  triggerBlobDownload,
} from '../utils/certificatePdfGenerator';

const MAX_PROJECT_FILE_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_PROJECT_EXT = new Set([
  'pdf',
  'zip',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'py',
  'js',
  'ts',
  'jsx',
  'tsx',
  'sql',
  'ipynb',
  'md',
  'txt',
  'png',
  'jpg',
  'jpeg',
]);

export const phase4Service = {
  // ============================================================================
  // CERTIFICATES (STUDENT + PUBLIC + ADMIN)
  // ============================================================================

  async getStudentCertificates(userId) {
    if (!userId) return { data: [], error: null };
    const { data, error } = await supabase
      .from('certificates')
      .select('*, course:courses(id, slug, title, thumbnail_url)')
      .eq('user_id', userId)
      .order('issued_date', { ascending: false });

    return { data: data || [], error };
  },

  async getCertificateByNumber(certificateNumber) {
    const { data, error } = await supabase
      .from('certificates')
      .select('*, course:courses(id, slug, title)')
      .eq('certificate_number', certificateNumber)
      .maybeSingle();
    return { data, error };
  },

  async issueCourseCertificate(courseId, targetUserId = null) {
    const params = { p_course_id: courseId };
    if (targetUserId) params.p_target_user_id = targetUserId;
    const { data, error } = await supabase.rpc('issue_course_certificate', params);
    return { data, error };
  },

  async downloadCertificatePdf(certificate, userIdForStorage = null) {
    if (certificate.pdf_storage_path) {
      const { data, error } = await supabase.storage
        .from('certificate-pdfs')
        .createSignedUrl(certificate.pdf_storage_path, 180);
      if (!error && data?.signedUrl) {
        const res = await fetch(data.signedUrl);
        if (res.ok) {
          const blob = await res.blob();
          triggerBlobDownload(blob, `${certificate.certificate_number}.pdf`);
          return { error: null };
        }
      }
    }

    // Generate once and persist to Storage if owned by current user
    let tpl = null;
    if (certificate.template_id) {
      const { data: specificTpl } = await supabase
        .from('certificate_templates')
        .select('*')
        .eq('id', certificate.template_id)
        .maybeSingle();
      tpl = specificTpl || null;
    }
    if (!tpl) {
      const { data: defaultTpl } = await supabase
        .from('certificate_templates')
        .select('*')
        .eq('is_default', true)
        .maybeSingle();
      tpl = defaultTpl || null;
    }

    const blob = await generateCertificatePdfBlob(certificate, tpl || null);
    const ownerFolder = certificate.user_id || userIdForStorage;

    if (ownerFolder && !certificate.pdf_storage_path) {
      const storagePath = `${ownerFolder}/${certificate.certificate_number}.pdf`;
      const { error: upErr } = await supabase.storage
        .from('certificate-pdfs')
        .upload(storagePath, blob, { contentType: 'application/pdf', upsert: true });

      if (!upErr) {
        await supabase
          .from('certificates')
          .update({ pdf_storage_path: storagePath })
          .eq('id', certificate.id);
      }
    }

    triggerBlobDownload(blob, `${certificate.certificate_number}.pdf`);
    return { error: null };
  },

  async verifyCertificatePublic(certificateNumber) {
    const { data, error } = await supabase.rpc('verify_certificate_public', {
      p_certificate_number: certificateNumber,
    });
    if (error) return { data: null, error };
    const row = Array.isArray(data) ? data[0] || null : data;
    return { data: row, error: null };
  },

  async adminGetCertificateOverview() {
    const [certsRes, eligibleRes] = await Promise.all([
      supabase
        .from('certificates')
        .select('id, certificate_number, recipient_name, certificate_title, issued_date, status, course_id, user_id, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('student_enrollments')
        .select('id, user_id, course_id, course_title, course_slug, certificate_eligible_at, student:profiles!student_enrollments_user_id_fkey(full_name, email)')
        .eq('certificate_eligible', true),
    ]);

    const certs = certsRes.data || [];
    const thisMonthPrefix = new Date().toISOString().slice(0, 7);
    const issuedSet = new Set(
      certs.filter((c) => c.status === 'valid' && c.user_id && c.course_id).map((c) => `${c.user_id}:${c.course_id}`)
    );

    const awaiting = (eligibleRes.data || []).filter(
      (e) => e.user_id && e.course_id && !issuedSet.has(`${e.user_id}:${e.course_id}`)
    );

    return {
      stats: {
        total: certs.length,
        valid: certs.filter((c) => c.status === 'valid').length,
        revoked: certs.filter((c) => c.status === 'revoked').length,
        thisMonth: certs.filter((c) => String(c.issued_date || '').startsWith(thisMonthPrefix)).length,
        awaitingCount: awaiting.length,
      },
      awaiting,
      certificates: certs,
      error: certsRes.error,
    };
  },

  async adminRevokeCertificate(certificateId, reason) {
    return supabase.rpc('revoke_certificate_admin', {
      p_certificate_id: certificateId,
      p_reason: reason,
    });
  },

  async adminGetTemplates() {
    const { data, error } = await supabase
      .from('certificate_templates')
      .select('*')
      .order('created_at', { ascending: false });
    return { data: data || [], error };
  },

  async adminSaveTemplate(payload, id = null) {
    if (id) {
      return supabase.from('certificate_templates').update(payload).eq('id', id).select('*').single();
    }
    return supabase.from('certificate_templates').insert([payload]).select('*').single();
  },

  async adminGetAuditLogs(certificateId) {
    const { data, error } = await supabase
      .from('certificate_audit_logs')
      .select('*')
      .eq('certificate_id', certificateId)
      .order('created_at', { ascending: false });
    return { data: data || [], error };
  },

  // ============================================================================
  // PRACTICAL PROJECTS & SUBMISSIONS
  // ============================================================================

  async getStudentProjects(userId) {
    const [projRes, subRes] = await Promise.all([
      supabase
        .from('projects')
        .select('*, course:courses(id, slug, title)')
        .eq('publication_status', 'published')
        .order('display_order', { ascending: true }),
      userId
        ? supabase.from('project_submissions').select('*').eq('user_id', userId)
        : Promise.resolve({ data: [] }),
    ]);

    const subByProject = new Map((subRes.data || []).map((s) => [s.project_id, s]));
    const projects = (projRes.data || []).map((p) => ({
      ...p,
      submission: subByProject.get(p.id) || null,
    }));

    return { data: projects, error: projRes.error };
  },

  async getProjectDetailBySlug(slug, userId) {
    const { data: project, error } = await supabase
      .from('projects')
      .select('*, course:courses(id, slug, title)')
      .eq('slug', slug)
      .maybeSingle();

    if (error || !project) return { data: null, error };

    const [rubricRes, subRes] = await Promise.all([
      supabase
        .from('project_rubric_criteria')
        .select('*')
        .eq('project_id', project.id)
        .order('display_order', { ascending: true }),
      userId
        ? supabase
            .from('project_submissions')
            .select('*')
            .eq('project_id', project.id)
            .eq('user_id', userId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    let scores = [];
    let history = [];
    if (subRes.data?.id) {
      const [scRes, histRes] = await Promise.all([
        supabase
          .from('project_evaluation_scores')
          .select('*')
          .eq('submission_id', subRes.data.id),
        supabase
          .from('project_submission_history')
          .select('*')
          .eq('submission_id', subRes.data.id)
          .order('created_at', { ascending: false }),
      ]);
      scores = scRes.data || [];
      history = histRes.data || [];
    }

    return {
      data: {
        project,
        rubric: rubricRes.data || [],
        submission: subRes.data || null,
        scores,
        history,
      },
      error: null,
    };
  },

  async uploadProjectFile(userId, projectId, file) {
    if (!file) return { fileMeta: null, error: new Error('No file selected') };
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_PROJECT_EXT.has(ext)) {
      return { fileMeta: null, error: new Error(`Unsupported file type ".${ext}".`) };
    }
    if (file.size > MAX_PROJECT_FILE_BYTES) {
      return { fileMeta: null, error: new Error('File must be 25 MB or less.') };
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${userId}/${projectId}/${Date.now()}-${cleanName}`;

    const { error: upErr } = await supabase.storage
      .from('project-submissions')
      .upload(storagePath, file, { upsert: true });

    if (upErr) return { fileMeta: null, error: upErr };
    return {
      fileMeta: { name: file.name, path: storagePath, size: file.size },
      error: null,
    };
  },

  async getSignedProjectFileUrl(storagePath) {
    const { data, error } = await supabase.storage
      .from('project-submissions')
      .createSignedUrl(storagePath, 300);
    return { url: data?.signedUrl || null, error };
  },

  async saveProjectSubmission({
    project,
    userId,
    existingSubmission,
    fields,
    submitNow = false,
  }) {
    const nextVersion =
      submitNow && existingSubmission?.status === 'needs_revision'
        ? (existingSubmission.version || 1) + 1
        : existingSubmission?.version || 1;

    const payload = {
      project_id: project.id,
      user_id: userId,
      course_id: project.course_id || null,
      version: nextVersion,
      github_url: fields.github_url?.trim() || null,
      demo_url: fields.demo_url?.trim() || null,
      project_description: fields.project_description?.trim() || '',
      implementation_explanation: fields.implementation_explanation?.trim() || '',
      challenges_faced: fields.challenges_faced?.trim() || '',
      additional_comments: fields.additional_comments?.trim() || '',
      file_paths: fields.file_paths || [],
      status: submitNow ? 'submitted' : 'draft',
      submitted_at: submitNow ? new Date().toISOString() : existingSubmission?.submitted_at || null,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('project_submissions')
      .upsert([payload], { onConflict: 'project_id,user_id' })
      .select('*')
      .single();

    if (!error && data && submitNow) {
      await supabase.from('project_submission_history').insert([
        {
          submission_id: data.id,
          version: nextVersion,
          status: 'submitted',
          snapshot: {
            github_url: payload.github_url,
            demo_url: payload.demo_url,
            project_description: payload.project_description,
          },
          actor_id: userId,
        },
      ]);

      await supabase.from('user_notifications').insert([
        {
          user_id: userId,
          title: `Project Submitted: ${project.title}`,
          message: `Version ${nextVersion} has been received and queued for review.`,
          link: `/projects/${project.slug}`,
          type: 'project',
        },
      ]);
    }

    return { data, error };
  },

  // Admin Project & Evaluation Methods
  async adminGetProjects() {
    const { data, error } = await supabase
      .from('projects')
      .select('*, course:courses(id, title, slug)')
      .order('updated_at', { ascending: false });
    return { data: data || [], error };
  },

  async adminGetProjectDetail(id) {
    const [projRes, rubRes] = await Promise.all([
      supabase.from('projects').select('*').eq('id', id).single(),
      supabase
        .from('project_rubric_criteria')
        .select('*')
        .eq('project_id', id)
        .order('display_order', { ascending: true }),
    ]);
    return { project: projRes.data || null, rubric: rubRes.data || [], error: projRes.error };
  },

  async adminSaveProject(payload, id = null) {
    if (id) {
      return supabase.from('projects').update(payload).eq('id', id).select('*').single();
    }
    return supabase.from('projects').insert([payload]).select('*').single();
  },

  async adminDeleteProject(id) {
    return supabase.from('projects').delete().eq('id', id);
  },

  async adminSaveRubricCriterion(payload) {
    return supabase.from('project_rubric_criteria').insert([payload]).select('*').single();
  },

  async adminDeleteRubricCriterion(id) {
    return supabase.from('project_rubric_criteria').delete().eq('id', id);
  },

  async adminGetProjectSubmissions({ status = '', projectId = '' } = {}) {
    let query = supabase
      .from('project_submissions')
      .select(
        '*, project:projects(id, title, slug, course_id), course:courses(id, title), student:profiles!project_submissions_user_id_fkey(id, full_name, email)'
      )
      .order('updated_at', { ascending: false });

    if (status) query = query.eq('status', status);
    if (projectId) query = query.eq('project_id', projectId);

    const { data, error } = await query;
    if (error) {
      // Fallback without explicit FK hint
      let q2 = supabase
        .from('project_submissions')
        .select('*, project:projects(id, title, slug, course_id), course:courses(id, title)')
        .order('updated_at', { ascending: false });
      if (status) q2 = q2.eq('status', status);
      if (projectId) q2 = q2.eq('project_id', projectId);
      const res2 = await q2;
      return { data: res2.data || [], error: res2.error };
    }
    return { data: data || [], error: null };
  },

  async adminEvaluateSubmission({ submissionId, decision, scores, studentFeedback, privateNotes }) {
    return supabase.rpc('evaluate_project_submission', {
      p_submission_id: submissionId,
      p_decision: decision,
      p_scores: scores,
      p_student_feedback: studentFeedback || '',
      p_private_notes: privateNotes || '',
    });
  },

  // ============================================================================
  // IN-APP NOTIFICATIONS
  // ============================================================================

  async getUserNotifications(userId, limit = 10) {
    if (!userId) return { data: [], unreadCount: 0 };
    const { data, error } = await supabase
      .from('user_notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) return { data: [], unreadCount: 0 };
    const rows = data || [];
    return {
      data: rows,
      unreadCount: rows.filter((n) => !n.is_read).length,
    };
  },

  async markNotificationRead(id) {
    return supabase.from('user_notifications').update({ is_read: true }).eq('id', id);
  },

  async markAllNotificationsRead(userId) {
    return supabase
      .from('user_notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
  },
};
