import { supabase } from './supabase';
import { STATUS_META, formatFieldLabel, getCategoryMeta } from '../data/formRegistry';

const TABLE = 'form_submissions';

const isMissingTableError = (error) =>
  Boolean(
    error &&
      (error.code === '42P01' ||
        error.code === 'PGRST205' ||
        String(error.message || '').toLowerCase().includes('form_submissions'))
  );

const makeEntry = (type, summary, adminUser, extra = {}) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  type,
  summary,
  admin_id: adminUser?.id || null,
  admin_name: adminUser?.full_name || adminUser?.email || 'Admin',
  timestamp: new Date().toISOString(),
  ...extra,
});

export async function submitCentralizedEnquiry({
  formId,
  formCategory,
  sourcePage,
  submitterName,
  organization,
  email,
  phone,
  payload = {},
  legacyTable = null,
  legacyId = null,
}) {
  try {
    const initialHistory = [
      {
        id: `${Date.now()}-init`,
        type: 'submitted',
        summary: `New submission via ${sourcePage || formId}`,
        admin_id: null,
        admin_name: submitterName || 'Website Visitor',
        timestamp: new Date().toISOString(),
      },
    ];

    const { error } = await supabase
      .from(TABLE)
      .insert([
        {
          form_id: formId,
          form_category: formCategory || 'other',
          source_page: sourcePage || null,
          submitter_name: submitterName || 'Unknown',
          organization: organization || null,
          email: email || '',
          phone: phone || null,
          payload,
          status: 'New',
          priority: 'Medium',
          activity_history: initialHistory,
          is_read: false,
          legacy_table: legacyTable,
          legacy_id: legacyId,
        },
      ]);

    if (error) {
      console.warn('Centralized form_submissions sync skipped:', error.message);
      return { data: null, error };
    }
    return { data: true, error: null };
  } catch (err) {
    console.warn('Centralized form_submissions sync failed:', err?.message || err);
    return { data: null, error: err };
  }
}

export const formManagementService = {
  async getSubmissions({
    category = 'all',
    status = '',
    assignedAdminId = '',
    fromDate = '',
    toDate = '',
    search = '',
    sortBy = 'created_at',
    sortDir = 'desc',
    page = 1,
    pageSize = 15,
  } = {}) {
    let query = supabase.from(TABLE).select('*', { count: 'exact' });

    if (category && category !== 'all') {
      query = query.eq('form_category', category);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (assignedAdminId === 'unassigned') {
      query = query.is('assigned_admin_id', null);
    } else if (assignedAdminId) {
      query = query.eq('assigned_admin_id', assignedAdminId);
    }
    if (fromDate) {
      query = query.gte('created_at', `${fromDate}T00:00:00`);
    }
    if (toDate) {
      query = query.lte('created_at', `${toDate}T23:59:59`);
    }
    if (search && search.trim()) {
      const term = search.trim().replace(/,/g, ' ');
      query = query.or(
        `submission_code.ilike.%${term}%,submitter_name.ilike.%${term}%,organization.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`
      );
    }

    const allowedSorts = ['created_at', 'submitter_name', 'organization', 'status', 'form_category', 'submission_code'];
    const safeSort = allowedSorts.includes(sortBy) ? sortBy : 'created_at';
    query = query.order(safeSort, { ascending: sortDir === 'asc' });

    const from = Math.max(0, (page - 1) * pageSize);
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;
    if (error) {
      return {
        data: [],
        totalCount: 0,
        error,
        missingTable: isMissingTableError(error),
      };
    }

    return { data: data || [], totalCount: count ?? 0, error: null, missingTable: false };
  },

  async getAllForExport(filters = {}) {
    const { data, error } = await this.getSubmissions({
      ...filters,
      page: 1,
      pageSize: 2000,
    });
    return { data, error };
  },

  async getOverviewStats() {
    const { data, error } = await supabase
      .from(TABLE)
      .select(
        'id, submission_code, form_id, form_category, submitter_name, organization, email, phone, status, priority, assigned_admin_id, assigned_admin_name, next_follow_up_at, follow_ups, is_read, created_at'
      )
      .order('created_at', { ascending: false });

    if (error) {
      return {
        data: null,
        error,
        missingTable: isMissingTableError(error),
      };
    }

    const rows = data || [];
    const counts = {
      total: rows.length,
      newCount: 0,
      pendingReview: 0,
      contacted: 0,
      inProgress: 0,
      converted: 0,
      rejectedClosed: 0,
      unreadCount: 0,
      unassignedCount: 0,
    };

    const byCategory = {
      university: 0,
      'corporate-training': 0,
      'hire-with-us': 0,
      partnership: 0,
      other: 0,
    };
    const byStatus = {};

    // Last 14 days trend buckets
    const trendMap = {};
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      trendMap[key] = 0;
    }

    rows.forEach((row) => {
      const bucket = STATUS_META[row.status]?.bucket || 'pending';
      if (bucket === 'new') counts.newCount += 1;
      else if (bucket === 'pending') counts.pendingReview += 1;
      else if (bucket === 'contacted') counts.contacted += 1;
      else if (bucket === 'in_progress') counts.inProgress += 1;
      else if (bucket === 'converted') counts.converted += 1;
      else if (bucket === 'closed') counts.rejectedClosed += 1;

      if (!row.is_read) counts.unreadCount += 1;
      if (!row.assigned_admin_id) counts.unassignedCount += 1;

      byCategory[row.form_category] = (byCategory[row.form_category] || 0) + 1;
      byStatus[row.status] = (byStatus[row.status] || 0) + 1;

      const dayKey = String(row.created_at || '').slice(0, 10);
      if (Object.prototype.hasOwnProperty.call(trendMap, dayKey)) {
        trendMap[dayKey] += 1;
      }
    });

    const trends = Object.entries(trendMap).map(([date, count]) => ({
      date,
      label: new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      }),
      count,
    }));

    const recent = rows.slice(0, 6);
    const unassigned = rows.filter((r) => !r.assigned_admin_id).slice(0, 6);
    const upcomingFollowUps = rows
      .filter((r) => r.next_follow_up_at && !['Converted', 'Rejected', 'Closed'].includes(r.status))
      .sort((a, b) => new Date(a.next_follow_up_at) - new Date(b.next_follow_up_at))
      .slice(0, 6);

    return {
      data: {
        counts,
        byCategory,
        byStatus,
        trends,
        recent,
        unassigned,
        upcomingFollowUps,
      },
      error: null,
      missingTable: false,
    };
  },

  async getAdminUsers() {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role')
      .order('full_name', { ascending: true });
    if (error) return { data: [], error };
    return { data: data || [], error: null };
  },

  async updateStatus(submission, newStatus, adminUser, note = '') {
    const prev = submission.status;
    if (prev === newStatus && !note) return { data: submission, error: null };

    const history = Array.isArray(submission.activity_history) ? [...submission.activity_history] : [];
    history.unshift(
      makeEntry('status_change', `Status changed from "${prev}" to "${newStatus}"`, adminUser, {
        previous_status: prev,
        new_status: newStatus,
        note: note || null,
      })
    );

    const { data, error } = await supabase
      .from(TABLE)
      .update({
        status: newStatus,
        activity_history: history,
        is_read: true,
        read_at: submission.read_at || new Date().toISOString(),
      })
      .eq('id', submission.id)
      .select()
      .single();

    return { data, error };
  },

  async bulkUpdateStatus(submissions, newStatus, adminUser) {
    const results = await Promise.all(
      submissions.map((sub) => this.updateStatus(sub, newStatus, adminUser))
    );
    const failed = results.find((r) => r.error);
    return { error: failed?.error || null };
  },

  async assignAdmin(submission, adminProfile, currentAdmin) {
    const history = Array.isArray(submission.activity_history) ? [...submission.activity_history] : [];
    const targetName = adminProfile ? adminProfile.full_name || adminProfile.email : 'Unassigned';
    history.unshift(
      makeEntry('assignment', `Assigned to ${targetName}`, currentAdmin, {
        assigned_admin_id: adminProfile?.id || null,
        assigned_admin_name: targetName,
      })
    );

    const { data, error } = await supabase
      .from(TABLE)
      .update({
        assigned_admin_id: adminProfile?.id || null,
        assigned_admin_name: adminProfile ? adminProfile.full_name || adminProfile.email : null,
        assigned_admin_email: adminProfile?.email || null,
        activity_history: history,
      })
      .eq('id', submission.id)
      .select()
      .single();

    return { data, error };
  },

  async bulkAssignAdmin(submissions, adminProfile, currentAdmin) {
    const results = await Promise.all(
      submissions.map((sub) => this.assignAdmin(sub, adminProfile, currentAdmin))
    );
    const failed = results.find((r) => r.error);
    return { error: failed?.error || null };
  },

  async addInternalNote(submission, text, adminUser) {
    const notes = Array.isArray(submission.internal_notes) ? [...submission.internal_notes] : [];
    const noteEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: text.trim(),
      author_id: adminUser?.id || null,
      author_name: adminUser?.full_name || adminUser?.email || 'Admin',
      created_at: new Date().toISOString(),
    };
    notes.unshift(noteEntry);

    const history = Array.isArray(submission.activity_history) ? [...submission.activity_history] : [];
    history.unshift(makeEntry('note', 'Added internal note', adminUser, { note: text.trim() }));

    const { data, error } = await supabase
      .from(TABLE)
      .update({
        internal_notes: notes,
        activity_history: history,
      })
      .eq('id', submission.id)
      .select()
      .single();

    return { data, error };
  },

  async scheduleFollowUp(submission, { scheduledAt, channel = 'Call', summary = '' }, adminUser) {
    const followUps = Array.isArray(submission.follow_ups) ? [...submission.follow_ups] : [];
    const followUp = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      scheduled_at: new Date(scheduledAt).toISOString(),
      channel,
      summary: summary.trim(),
      completed: false,
      outcome: '',
      created_by: adminUser?.full_name || adminUser?.email || 'Admin',
      created_at: new Date().toISOString(),
    };
    followUps.unshift(followUp);

    const nextPending = followUps
      .filter((f) => !f.completed)
      .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))[0];

    const history = Array.isArray(submission.activity_history) ? [...submission.activity_history] : [];
    history.unshift(
      makeEntry(
        'follow_up',
        `Scheduled ${channel} follow-up for ${new Date(scheduledAt).toLocaleString()}`,
        adminUser,
        { summary: summary.trim() }
      )
    );

    const { data, error } = await supabase
      .from(TABLE)
      .update({
        follow_ups: followUps,
        next_follow_up_at: nextPending?.scheduled_at || null,
        activity_history: history,
      })
      .eq('id', submission.id)
      .select()
      .single();

    return { data, error };
  },

  async completeFollowUp(submission, followUpId, outcome, adminUser) {
    const followUps = (Array.isArray(submission.follow_ups) ? submission.follow_ups : []).map((f) =>
      f.id === followUpId
        ? {
            ...f,
            completed: true,
            completed_at: new Date().toISOString(),
            outcome: outcome.trim(),
          }
        : f
    );

    const nextPending = followUps
      .filter((f) => !f.completed)
      .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))[0];

    const history = Array.isArray(submission.activity_history) ? [...submission.activity_history] : [];
    history.unshift(
      makeEntry('follow_up_completed', 'Completed scheduled follow-up', adminUser, {
        outcome: outcome.trim(),
      })
    );

    const { data, error } = await supabase
      .from(TABLE)
      .update({
        follow_ups: followUps,
        next_follow_up_at: nextPending?.scheduled_at || null,
        activity_history: history,
      })
      .eq('id', submission.id)
      .select()
      .single();

    return { data, error };
  },

  async getUnreadNotifications(limit = 8) {
    const { data, count, error } = await supabase
      .from(TABLE)
      .select('id, submission_code, form_category, submitter_name, organization, created_at', {
        count: 'exact',
      })
      .eq('is_read', false)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      return { data: [], unreadCount: 0, error };
    }
    return { data: data || [], unreadCount: count ?? 0, error: null };
  },

  async markAsRead(id) {
    return supabase
      .from(TABLE)
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', id);
  },

  async markAllAsRead() {
    return supabase
      .from(TABLE)
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('is_read', false);
  },

  exportSubmissions(rows, format = 'csv', filenamePrefix = 'learndepth_submissions') {
    if (!rows || rows.length === 0) return;

    // Collect all dynamic payload keys across selected/filtered rows
    const dynamicKeys = new Set();
    rows.forEach((row) => {
      if (row.payload && typeof row.payload === 'object') {
        Object.keys(row.payload).forEach((k) => dynamicKeys.add(k));
      }
    });
    const payloadKeys = Array.from(dynamicKeys);

    const baseHeaders = [
      'Submission ID',
      'Category',
      'Form ID',
      'Name',
      'Organization',
      'Email',
      'Phone',
      'Status',
      'Assigned Admin',
      'Submitted At',
      'Next Follow-up',
      'Source Page',
    ];
    const headers = [...baseHeaders, ...payloadKeys.map((k) => formatFieldLabel(k))];

    const buildRowValues = (row) => {
      const catLabel = getCategoryMeta(row.form_category).label;
      const baseVals = [
        row.submission_code || row.id,
        catLabel,
        row.form_id,
        row.submitter_name,
        row.organization || '',
        row.email,
        row.phone || '',
        row.status,
        row.assigned_admin_name || 'Unassigned',
        row.created_at ? new Date(row.created_at).toLocaleString() : '',
        row.next_follow_up_at ? new Date(row.next_follow_up_at).toLocaleString() : '',
        row.source_page || '',
      ];
      const payloadVals = payloadKeys.map((k) => {
        const val = row.payload?.[k];
        if (val === null || val === undefined) return '';
        if (typeof val === 'object') return JSON.stringify(val);
        return String(val);
      });
      return [...baseVals, ...payloadVals];
    };

    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === 'xls') {
      const esc = (v) =>
        String(v ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      const tableHtml = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="UTF-8" /></head>
        <body>
          <table border="1">
            <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>
              ${rows
                .map((r) => `<tr>${buildRowValues(r).map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`)
                .join('')}
            </tbody>
          </table>
        </body>
        </html>
      `;
      const blob = new Blob([tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filenamePrefix}_${dateStamp}.xls`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvContent = [
      headers.map(q).join(','),
      ...rows.map((r) => buildRowValues(r).map(q).join(',')),
    ].join('\r\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenamePrefix}_${dateStamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
