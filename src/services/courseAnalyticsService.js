import { supabase } from '../admin/services/supabase';

export function getDateRangeBounds(rangeKey, customStart = '', customEnd = '') {
  const now = new Date();
  if (rangeKey === 'all') {
    return { startAt: null, endAt: null, label: 'All Time' };
  }
  if (rangeKey === 'custom') {
    return {
      startAt: customStart ? new Date(customStart).toISOString() : null,
      endAt: customEnd ? new Date(`${customEnd}T23:59:59`).toISOString() : null,
      label: `${customStart || 'Start'} to ${customEnd || 'Today'}`,
    };
  }
  const days = rangeKey === '7d' ? 7 : rangeKey === '90d' ? 90 : 30;
  const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    startAt: start.toISOString(),
    endAt: now.toISOString(),
    label: `Last ${days} Days`,
  };
}

const escapeCsvCell = (val) => {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export function downloadCsvReport({ filename, reportTitle, dateRangeLabel, headers, rows }) {
  const metaLines = [
    [`Report`, reportTitle],
    [`Generated At`, new Date().toISOString()],
    [`Date Range`, dateRangeLabel || 'All Time'],
    [],
  ];

  const allRows = [...metaLines, headers, ...rows];
  const csvContent = allRows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const courseAnalyticsService = {
  async getCourseAnalyticsOverview(courseId, { startAt = null, endAt = null } = {}) {
    const { data, error } = await supabase.rpc('get_course_analytics_overview', {
      p_course_id: courseId,
      p_start_at: startAt,
      p_end_at: endAt,
    });
    return { data, error };
  },

  async getCourseStudentAnalytics(
    courseId,
    { search = '', status = '', page = 1, pageSize = 20 } = {}
  ) {
    const { data, error } = await supabase.rpc('get_course_student_analytics', {
      p_course_id: courseId,
      p_search: search || null,
      p_status: status || null,
      p_page: page,
      p_page_size: pageSize,
    });
    return { data, error };
  },

  async getCoursesComparisonAnalytics(courseIds = []) {
    const { data, error } = await supabase.rpc('get_courses_comparison_analytics', {
      p_course_ids: courseIds && courseIds.length > 0 ? courseIds : null,
    });
    return { data: data || [], error };
  },

  async bulkUpdateCoursesSafe(courseIds, action, categoryId = null) {
    const { data, error } = await supabase.rpc('bulk_update_courses_safe', {
      p_course_ids: courseIds,
      p_action: action,
      p_category_id: categoryId,
    });
    return { data, error };
  },

  async exportCourseConfigurationJson(courseId) {
    const [courseRes, modulesRes, lessonsRes] = await Promise.all([
      supabase
        .from('courses')
        .select(
          'id, slug, title, short_description, full_description, difficulty_level, access_type, duration, course_format, language, visibility, publication_status, enrollment_mode, enrollment_enabled, prerequisite_mode, progression_mode, completion_rules, certificate_rules, schedule_config'
        )
        .eq('id', courseId)
        .single(),
      supabase
        .from('course_modules')
        .select('id, title, slug, description, display_order, is_required, unlock_after_previous, availability_status')
        .eq('course_id', courseId)
        .order('display_order', { ascending: true }),
      supabase
        .from('course_lessons')
        .select('id, module_id, title, slug, lesson_type, duration, display_order, publication_status, is_free_preview, is_required, module:course_modules!inner(course_id)')
        .eq('module.course_id', courseId)
        .order('display_order', { ascending: true }),
    ]);

    if (courseRes.error || !courseRes.data) {
      return { error: courseRes.error || new Error('Course not found') };
    }

    const payload = {
      exported_at: new Date().toISOString(),
      course: courseRes.data,
      modules: modulesRes.data || [],
      lessons: (lessonsRes.data || []).map(({ module: _m, ...rest }) => rest),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${courseRes.data.slug || 'course'}-config.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return { error: null };
  },
};
