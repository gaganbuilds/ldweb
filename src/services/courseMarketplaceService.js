import { supabase } from '../admin/services/supabase';

const MAX_THUMB_BYTES = 3 * 1024 * 1024; // 3 MB
const ALLOWED_THUMB_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const isMissingTableError = (error) =>
  Boolean(
    error &&
      (error.code === '42P01' ||
        error.code === 'PGRST205' ||
        String(error.message || '').toLowerCase().includes('courses'))
  );

export const courseMarketplaceService = {
  async getCategories() {
    const { data, error } = await supabase
      .from('course_categories')
      .select('id, name, slug, description, display_order')
      .eq('status', 'active')
      .order('display_order', { ascending: true });

    if (error) return { data: [], error, missingTable: isMissingTableError(error) };
    return { data: data || [], error: null, missingTable: false };
  },

  async getFeaturedCourses(limit = 4) {
    const { data, error } = await supabase
      .from('courses')
      .select(
        'id, slug, title, short_description, thumbnail_url, difficulty_level, access_type, price, currency, duration, course_format, instructor_name, is_featured, category:course_categories(id, name, slug)'
      )
      .eq('publication_status', 'published')
      .or('visibility.eq.public,visibility.is.null')
      .eq('is_featured', true)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) return { data: [], error, missingTable: isMissingTableError(error) };
    return { data: data || [], error: null, missingTable: false };
  },

  async getMarketplaceCourses({
    search = '',
    categorySlug = 'all',
    level = '',
    accessType = '',
    sortBy = 'featured',
    page = 1,
    pageSize = 9,
  } = {}) {
    let query = supabase
      .from('courses')
      .select(
        'id, slug, title, short_description, thumbnail_url, difficulty_level, access_type, price, currency, duration, course_format, instructor_name, skills, technologies, is_featured, created_at, category:course_categories(id, name, slug)',
        { count: 'exact' }
      )
      .eq('publication_status', 'published')
      .or('visibility.eq.public,visibility.is.null');

    if (level) {
      query = query.eq('difficulty_level', level);
    }
    if (accessType) {
      query = query.eq('access_type', accessType);
    }

    if (sortBy === 'az') {
      query = query.order('title', { ascending: true });
    } else if (sortBy === 'newest') {
      query = query.order('created_at', { ascending: false });
    } else {
      query = query.order('is_featured', { ascending: false }).order('created_at', { ascending: false });
    }

    const { data, error } = await query;
    if (error) {
      return {
        data: [],
        totalCount: 0,
        error,
        missingTable: isMissingTableError(error),
      };
    }

    let filtered = data || [];

    if (categorySlug && categorySlug !== 'all') {
      filtered = filtered.filter((c) => c.category?.slug === categorySlug);
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((c) => {
        const skillsText = Array.isArray(c.skills) ? c.skills.join(' ').toLowerCase() : '';
        const techText = Array.isArray(c.technologies) ? c.technologies.join(' ').toLowerCase() : '';
        const catText = (c.category?.name || '').toLowerCase();
        return (
          (c.title || '').toLowerCase().includes(q) ||
          (c.short_description || '').toLowerCase().includes(q) ||
          skillsText.includes(q) ||
          techText.includes(q) ||
          catText.includes(q)
        );
      });
    }

    const totalCount = filtered.length;
    const start = Math.max(0, (page - 1) * pageSize);
    const paged = filtered.slice(start, start + pageSize);

    return {
      data: paged,
      totalCount,
      error: null,
      missingTable: false,
    };
  },

  async getCourseBySlug(slug, { allowDraftForAdmin = false } = {}) {
    let query = supabase
      .from('courses')
      .select(
        '*, category:course_categories(id, name, slug)'
      )
      .eq('slug', slug);

    if (!allowDraftForAdmin) {
      query = query.eq('publication_status', 'published');
    }

    const { data: course, error } = await query.maybeSingle();
    if (error || !course) {
      return { data: null, error, missingTable: isMissingTableError(error) };
    }

    const { data: modules, error: modErr } = await supabase
      .from('course_modules')
      .select('*, lessons:course_lessons(*)')
      .eq('course_id', course.id)
      .order('display_order', { ascending: true });

    if (modErr) {
      console.warn('[courseMarketplaceService.getCourseBySlug] modules query error:', modErr);
    }

    const normalizedModules = (modules || [])
      .filter(
        (mod) =>
          allowDraftForAdmin ||
          ((mod.status || 'published') === 'published' && mod.availability_status !== 'hidden')
      )
      .map((mod) => ({
        ...mod,
        lessons: (mod.lessons || [])
          .filter((l) => allowDraftForAdmin || (l.publication_status || 'published') === 'published')
          .sort((a, b) => (a.display_order || 0) - (b.display_order || 0)),
      }));

    return {
      data: {
        ...course,
        modules: normalizedModules,
      },
      error: null,
      missingTable: false,
    };
  },

  async getRelatedCourses(course, limit = 4) {
    if (!course) return { data: [] };
    const { data, error } = await supabase
      .from('courses')
      .select(
        'id, slug, title, short_description, thumbnail_url, difficulty_level, access_type, price, currency, duration, course_format, instructor_name, is_featured, category:course_categories(id, name, slug)'
      )
      .eq('publication_status', 'published')
      .or('visibility.eq.public,visibility.is.null')
      .neq('id', course.id)
      .order('is_featured', { ascending: false })
      .limit(12);

    if (error || !data) return { data: [] };

    const sameCat = data.filter((c) => c.category?.id && c.category.id === course.category_id);
    const others = data.filter((c) => !c.category?.id || c.category.id !== course.category_id);
    return { data: [...sameCat, ...others].slice(0, limit) };
  },

  async getEnrollmentForCourse(userId, courseId, courseSlug) {
    if (!userId) return { data: null, error: null };
    const { data, error } = await supabase
      .from('student_enrollments')
      .select('*')
      .eq('user_id', userId)
      .or(`course_id.eq.${courseId},course_slug.eq.${courseSlug}`)
      .maybeSingle();

    return { data: data || null, error };
  },

  async enrollInFreeCourse(courseId) {
    const { data, error } = await supabase.rpc('enroll_in_free_course', {
      p_course_id: courseId,
    });
    return { data, error };
  },

  async getMyLearningEnrollments(userId) {
    if (!userId) return { data: [], error: null };
    const { data: enrollments, error } = await supabase
      .from('student_enrollments')
      .select('*')
      .eq('user_id', userId)
      .neq('status', 'cancelled')
      .order('enrolled_at', { ascending: false });

    if (error) return { data: [], error };
    if (!enrollments || enrollments.length === 0) return { data: [], error: null };

    const slugs = enrollments.map((e) => e.course_slug).filter(Boolean);
    const { data: coursesData } = await supabase
      .from('courses')
      .select('id, slug, title, short_description, thumbnail_url, difficulty_level, access_type, duration, category:course_categories(name, slug)')
      .in('slug', slugs);

    const bySlug = new Map((coursesData || []).map((c) => [c.slug, c]));
    const enriched = enrollments.map((e) => ({
      ...e,
      course: bySlug.get(e.course_slug) || null,
    }));

    return { data: enriched, error: null };
  },

  // ============================================================================
  // ADMIN COURSE MANAGEMENT METHODS
  // ============================================================================

  async adminGetCourses({ search = '', categoryId = '', status = '' } = {}) {
    let query = supabase
      .from('courses')
      .select('*, category:course_categories(id, name, slug)')
      .order('updated_at', { ascending: false });

    if (categoryId) query = query.eq('category_id', categoryId);
    if (status) query = query.eq('publication_status', status);
    if (search && search.trim()) {
      const term = search.trim().replace(/,/g, ' ');
      query = query.or(`title.ilike.%${term}%,slug.ilike.%${term}%`);
    }

    const { data, error } = await query;
    return { data: data || [], error, missingTable: isMissingTableError(error) };
  },

  async adminGetCourseById(id) {
    const { data: course, error } = await supabase
      .from('courses')
      .select('*, category:course_categories(id, name, slug)')
      .eq('id', id)
      .single();

    if (error || !course) return { data: null, error };

    const { data: modules } = await supabase
      .from('course_modules')
      .select(
        'id, title, description, display_order, lessons:course_lessons(id, title, description, lesson_type, duration, display_order, publication_status)'
      )
      .eq('course_id', course.id)
      .order('display_order', { ascending: true });

    return {
      data: {
        ...course,
        modules: (modules || []).map((m) => ({
          ...m,
          lessons: (m.lessons || []).sort((a, b) => (a.display_order || 0) - (b.display_order || 0)),
        })),
      },
      error: null,
    };
  },

  async adminSaveCourse(coursePayload, existingId = null) {
    if (existingId) {
      const { data, error } = await supabase
        .from('courses')
        .update(coursePayload)
        .eq('id', existingId)
        .select('*')
        .single();
      return { data, error };
    }
    const { data, error } = await supabase
      .from('courses')
      .insert([coursePayload])
      .select('*')
      .single();
    return { data, error };
  },

  async adminDeleteCourse(id) {
    return supabase.from('courses').delete().eq('id', id);
  },

  async adminUploadThumbnail(file) {
    if (!file) return { url: null, error: new Error('No file selected.') };
    if (!ALLOWED_THUMB_TYPES.includes(file.type)) {
      return { url: null, error: new Error('Please upload a PNG, JPG, or WebP image.') };
    }
    if (file.size > MAX_THUMB_BYTES) {
      return { url: null, error: new Error('Thumbnail must be 3 MB or less.') };
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `thumbnails/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('course-thumbnails')
      .upload(filePath, file, { upsert: true });

    if (uploadError) return { url: null, error: uploadError };

    const { data } = supabase.storage.from('course-thumbnails').getPublicUrl(filePath);
    return { url: data?.publicUrl || null, error: null };
  },

  async adminSaveModule(moduleData, existingId = null) {
    if (existingId) {
      return supabase.from('course_modules').update(moduleData).eq('id', existingId).select('*').single();
    }
    return supabase.from('course_modules').insert([moduleData]).select('*').single();
  },

  async adminDeleteModule(id) {
    return supabase.from('course_modules').delete().eq('id', id);
  },

  async adminSaveLesson(lessonData, existingId = null) {
    if (existingId) {
      return supabase.from('course_lessons').update(lessonData).eq('id', existingId).select('*').single();
    }
    return supabase.from('course_lessons').insert([lessonData]).select('*').single();
  },

  async adminDeleteLesson(id) {
    return supabase.from('course_lessons').delete().eq('id', id);
  },
};
