import { supabase } from '../admin/services/supabase';

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_THUMB_BYTES = 3 * 1024 * 1024;
const MAX_BANNER_BYTES = 5 * 1024 * 1024;

const isMissingTableError = (err) => {
  const msg = String(err?.message || '').toLowerCase();
  return err?.code === '42P01' || msg.includes('does not exist') || msg.includes('schema cache');
};

export const toCourseSlug = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

export const validateCourseForPublish = (course) => {
  const errors = [];
  if (!course?.title?.trim()) errors.push('Course title is required.');
  if (!course?.slug?.trim()) errors.push('Course slug is required.');
  if (!course?.short_description?.trim() && !course?.full_description?.trim()) {
    errors.push('Short or full description is required.');
  }
  if (!course?.category_id) errors.push('Course category is required.');
  if (!course?.difficulty_level) errors.push('Difficulty level is required.');
  if (!course?.access_type) errors.push('Access configuration is required.');
  if (course?.access_type === 'paid' && (course?.price === null || course?.price === undefined || course?.price === '')) {
    errors.push('Price is required for paid courses.');
  }
  if (!course?.thumbnail_url?.trim()) {
    errors.push('Course thumbnail image is required before publishing.');
  }
  return {
    valid: errors.length === 0,
    errors,
  };
};

export const courseBuilderService = {
  async getCourseDashboardData({
    search = '',
    status = '',
    categoryId = '',
    difficulty = '',
    instructor = '',
    sortBy = 'updated',
  } = {}) {
    const [coursesRes, catRes, enrollRes] = await Promise.all([
      supabase
        .from('courses')
        .select('*, category:course_categories(id, name, slug)')
        .order('updated_at', { ascending: false }),
      supabase
        .from('course_categories')
        .select('id, name, slug')
        .order('display_order', { ascending: true }),
      supabase.from('student_enrollments').select('course_slug, status'),
    ]);

    if (coursesRes.error) {
      return {
        courses: [],
        allCoursesCount: 0,
        stats: { total: 0, published: 0, draft: 0, unpublished: 0, archived: 0, recentlyUpdated: 0 },
        categories: catRes.data || [],
        instructors: [],
        error: coursesRes.error,
        missingTable: isMissingTableError(coursesRes.error),
      };
    }

    const rawCourses = coursesRes.data || [];
    const enrollmentCounts = new Map();
    for (const row of enrollRes.data || []) {
      if (row.course_slug && row.status !== 'cancelled') {
        enrollmentCounts.set(row.course_slug, (enrollmentCounts.get(row.course_slug) || 0) + 1);
      }
    }

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const stats = {
      total: rawCourses.length,
      published: rawCourses.filter((c) => c.publication_status === 'published').length,
      draft: rawCourses.filter((c) => c.publication_status === 'draft').length,
      unpublished: rawCourses.filter((c) => c.publication_status === 'unpublished').length,
      archived: rawCourses.filter((c) => c.publication_status === 'archived').length,
      recentlyUpdated: rawCourses.filter(
        (c) => c.updated_at && new Date(c.updated_at).getTime() >= sevenDaysAgo
      ).length,
    };

    const instructorsSet = new Set();
    for (const c of rawCourses) {
      if (c.instructor_name && c.instructor_name.trim()) {
        instructorsSet.add(c.instructor_name.trim());
      }
    }

    let filtered = rawCourses.map((c) => ({
      ...c,
      enrollment_count: enrollmentCounts.get(c.slug) || 0,
    }));

    if (status) filtered = filtered.filter((c) => c.publication_status === status);
    if (categoryId) filtered = filtered.filter((c) => c.category_id === categoryId);
    if (difficulty) filtered = filtered.filter((c) => c.difficulty_level === difficulty);
    if (instructor) filtered = filtered.filter((c) => c.instructor_name === instructor);

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (c) =>
          (c.title || '').toLowerCase().includes(q) ||
          (c.slug || '').toLowerCase().includes(q)
      );
    }

    if (sortBy === 'newest') {
      filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    } else if (sortBy === 'az') {
      filtered.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else {
      filtered.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    }

    return {
      courses: filtered,
      allCoursesCount: rawCourses.length,
      stats,
      categories: catRes.data || [],
      instructors: Array.from(instructorsSet).sort(),
      error: null,
      missingTable: false,
    };
  },

  async getCourseById(id) {
    const { data, error } = await supabase
      .from('courses')
      .select('*, category:course_categories(id, name, slug)')
      .eq('id', id)
      .single();

    if (error || !data) return { data: null, error };

    const { count: modulesCount } = await supabase
      .from('course_modules')
      .select('id', { count: 'exact', head: true })
      .eq('course_id', data.id);

    return {
      data: {
        ...data,
        modules_count: modulesCount || 0,
      },
      error: null,
    };
  },

  async checkSlugAvailable(slug, excludeCourseId = null) {
    const clean = toCourseSlug(slug);
    if (!clean) return { available: false, slug: '' };
    let query = supabase.from('courses').select('id').eq('slug', clean);
    if (excludeCourseId) query = query.neq('id', excludeCourseId);
    const { data, error } = await query.maybeSingle();
    if (error) return { available: false, slug: clean, error };
    return { available: !data, slug: clean, error: null };
  },

  async createCourse(payload, userId = null) {
    const cleanSlug = toCourseSlug(payload.slug || payload.title);
    const { available } = await this.checkSlugAvailable(cleanSlug);
    if (!available) {
      return { data: null, error: new Error(`The slug "${cleanSlug}" is already in use.`) };
    }

    const insertPayload = {
      ...payload,
      slug: cleanSlug,
      publication_status: 'draft',
      created_by: userId || null,
      updated_by: userId || null,
    };

    const { data, error } = await supabase
      .from('courses')
      .insert([insertPayload])
      .select('*')
      .single();

    return { data, error };
  },

  async updateCourse(id, payload, userId = null) {
    if (payload.slug) {
      const cleanSlug = toCourseSlug(payload.slug);
      const { available } = await this.checkSlugAvailable(cleanSlug, id);
      if (!available) {
        return { data: null, error: new Error(`The slug "${cleanSlug}" is already in use.`) };
      }
      payload = { ...payload, slug: cleanSlug };
    }

    let updatePayload = {
      ...payload,
      ...(userId ? { updated_by: userId } : {}),
    };

    for (let attempt = 0; attempt < 18; attempt += 1) {
      const { data, error } = await supabase
        .from('courses')
        .update(updatePayload)
        .eq('id', id)
        .select('*, category:course_categories(id, name, slug)')
        .single();

      if (!error) {
        return { data, error: null };
      }

      const msg = String(error.message || '');
      const colMatch = msg.match(/Could not find the '([^']+)' column of 'courses' in the schema cache/i);
      if ((error.code === 'PGRST204' || colMatch) && colMatch?.[1] && colMatch[1] in updatePayload) {
        console.warn(
          `[courseBuilderService] Column "${colMatch[1]}" missing in Supabase schema cache. Run setup_course_builder_phase9_certification.sql / setup_course_builder_phase9_seo.sql and reload schema.`
        );
        const { [colMatch[1]]: _omitted, ...rest } = updatePayload;
        updatePayload = rest;
        continue;
      }

      return { data, error };
    }

    return {
      data: null,
      error: new Error('Could not save course: database schema is missing required columns.'),
    };
  },

  async setCourseStatus(id, nextStatus, userId = null) {
    const patch = {
      publication_status: nextStatus,
      ...(userId ? { updated_by: userId } : {}),
    };
    if (nextStatus === 'published') {
      patch.published_at = new Date().toISOString();
      patch.archived_at = null;
    } else if (nextStatus === 'archived') {
      patch.archived_at = new Date().toISOString();
    }
    return supabase
      .from('courses')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
  },

  async duplicateCourse(id, userId = null) {
    const { data: source, error: fetchErr } = await supabase
      .from('courses')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchErr || !source) {
      return { data: null, error: fetchErr || new Error('Source course not found.') };
    }

    const baseSlug = `${source.slug}-copy`;
    let candidateSlug = baseSlug;
    let counter = 2;
    while (true) {
      const { available } = await this.checkSlugAvailable(candidateSlug);
      if (available) break;
      candidateSlug = `${baseSlug}-${counter}`;
      counter += 1;
      if (counter > 50) break;
    }

    const copyPayload = {
      slug: candidateSlug,
      title: `${source.title} (Copy)`,
      short_description: source.short_description || '',
      full_description: source.full_description || '',
      thumbnail_url: source.thumbnail_url || null,
      banner_url: source.banner_url || null,
      intro_video_url: source.intro_video_url || null,
      category_id: source.category_id || null,
      difficulty_level: source.difficulty_level || 'Beginner',
      access_type: source.access_type || 'free',
      price: source.price ?? null,
      currency: source.currency || 'INR',
      duration: source.duration || null,
      course_format: source.course_format || 'Self-Paced',
      language: source.language || 'English',
      instructor_name: source.instructor_name || null,
      instructor_role: source.instructor_role || null,
      learning_outcomes: Array.isArray(source.learning_outcomes) ? source.learning_outcomes : [],
      prerequisites: Array.isArray(source.prerequisites) ? source.prerequisites : [],
      target_audience: Array.isArray(source.target_audience) ? source.target_audience : [],
      skills: Array.isArray(source.skills) ? source.skills : [],
      technologies: Array.isArray(source.technologies) ? source.technologies : [],
      highlights: Array.isArray(source.highlights) ? source.highlights : [],
      certificate_available: Boolean(source.certificate_available),
      require_project_approval: Boolean(source.require_project_approval),
      ...(source.completion_rules ? { completion_rules: source.completion_rules } : {}),
      ...(source.certificate_rules ? { certificate_rules: source.certificate_rules } : {}),
      certificate_template_id: source.certificate_template_id || null,
      certificate_category_id: source.certificate_category_id || null,
      certificate_display_name: source.certificate_display_name || null,
      certificate_description: source.certificate_description || null,
      seo_title: source.seo_title || null,
      seo_description: source.seo_description || null,
      canonical_url: source.canonical_url || null,
      seo_index: source.seo_index !== false,
      seo_follow: source.seo_follow !== false,
      og_title: source.og_title || null,
      og_description: source.og_description || null,
      og_image_url: source.og_image_url || null,
      twitter_title: source.twitter_title || null,
      twitter_description: source.twitter_description || null,
      twitter_image_url: source.twitter_image_url || null,
      visibility: source.visibility || 'public',
      is_featured: false,
      publication_status: 'draft',
      created_by: userId || null,
      updated_by: userId || null,
    };

    return supabase.from('courses').insert([copyPayload]).select('*').single();
  },

  async safeDeleteCourse(course) {
    if (!course?.id) return { error: new Error('Invalid course.') };

    const safeCount = async (table, applyFilter) => {
      const q = applyFilter(supabase.from(table).select('id', { count: 'exact', head: true }));
      const { count, error } = await q;
      if (error) {
        // If optional future/postponed table doesn't exist, treat as 0; otherwise fail safe
        if (isMissingTableError(error)) return 0;
        throw error;
      }
      return count || 0;
    };

    try {
      const [
        enrollCount,
        certCount,
        moduleCount,
        quizAttemptCount,
        projectCount,
        submissionCount,
        progressCount,
        orderCount,
      ] = await Promise.all([
        safeCount('student_enrollments', (q) =>
          q.or(`course_id.eq.${course.id},course_slug.eq.${course.slug}`)
        ),
        safeCount('certificates', (q) => q.eq('course_id', course.id)),
        safeCount('course_modules', (q) => q.eq('course_id', course.id)),
        safeCount('quiz_attempts', (q) => q.eq('course_id', course.id)),
        safeCount('projects', (q) => q.eq('course_id', course.id)),
        safeCount('project_submissions', (q) => q.eq('course_id', course.id)),
        safeCount('student_lesson_progress', (q) => q.eq('course_id', course.id)),
        safeCount('course_orders', (q) => q.eq('course_id', course.id)),
      ]);

      const blockers = [];
      if (enrollCount > 0) blockers.push(`${enrollCount} enrollment(s)`);
      if (certCount > 0) blockers.push(`${certCount} certificate(s)`);
      if (moduleCount > 0) blockers.push(`${moduleCount} module(s)`);
      if (quizAttemptCount > 0) blockers.push(`${quizAttemptCount} quiz attempt(s)`);
      if (projectCount > 0) blockers.push(`${projectCount} project(s)`);
      if (submissionCount > 0) blockers.push(`${submissionCount} project submission(s)`);
      if (progressCount > 0) blockers.push(`${progressCount} lesson progress record(s)`);
      if (orderCount > 0) blockers.push(`${orderCount} order(s)`);

      if (blockers.length > 0) {
        return {
          blocked: true,
          error: new Error(
            `Cannot delete "${course.title}" because it has ${blockers.join(', ')}. Archive it instead to preserve historical records.`
          ),
        };
      }
    } catch (checkErr) {
      return {
        blocked: true,
        error: new Error(
          checkErr?.message || 'Could not verify dependent records before deletion. Archive the course instead.'
        ),
      };
    }

    const { error } = await supabase.from('courses').delete().eq('id', course.id);
    return { blocked: false, error };
  },

  async uploadPresentationImage(file, folder = 'thumbnails') {
    if (!file) return { url: null, error: new Error('No file selected.') };
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return { url: null, error: new Error('Please upload a PNG, JPG, or WebP image.') };
    }
    const maxBytes = folder === 'banners' ? MAX_BANNER_BYTES : MAX_THUMB_BYTES;
    if (file.size > maxBytes) {
      return {
        url: null,
        error: new Error(
          folder === 'banners'
            ? 'Banner image must be 5 MB or less.'
            : 'Thumbnail image must be 3 MB or less.'
        ),
      };
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('course-thumbnails')
      .upload(filePath, file, { upsert: true });

    if (uploadError) return { url: null, error: uploadError };

    const { data } = supabase.storage.from('course-thumbnails').getPublicUrl(filePath);
    return { url: data?.publicUrl || null, error: null };
  },
};
