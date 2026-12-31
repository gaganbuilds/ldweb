import { supabase } from '../admin/services/supabase';
import { toCourseSlug } from './courseBuilderService';

export const SUPPORTED_LESSON_TYPES = [
  { value: 'video', label: 'Video' },
  { value: 'reading', label: 'Reading' },
  { value: 'pdf', label: 'PDF' },
  { value: 'presentation', label: 'Presentation' },
  { value: 'external_resource', label: 'External Resource' },
  { value: 'quiz', label: 'Quiz' },
  { value: 'exercise', label: 'Exercise' },
  { value: 'project', label: 'Project' },
];

const VALID_LESSON_TYPE_SET = new Set(SUPPORTED_LESSON_TYPES.map((t) => t.value));

const parseDurationMinutes = (str) => {
  if (!str) return 0;
  const s = String(str).toLowerCase().trim();
  if (!s) return 0;
  let total = 0;
  const hrMatch = s.match(/(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)/);
  const minMatch = s.match(/(\d+(?:\.\d+)?)\s*(m|min|mins|minute|minutes)/);
  if (hrMatch) total += Math.round(parseFloat(hrMatch[1]) * 60);
  if (minMatch) total += Math.round(parseFloat(minMatch[1]));
  if (!hrMatch && !minMatch) {
    const bare = parseFloat(s);
    if (!Number.isNaN(bare)) total += Math.round(bare);
  }
  return total;
};

export const formatMinutesLabel = (mins) => {
  if (!mins || mins <= 0) return '0 min';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
};

const buildUniqueSlug = (base, existingSlugs) => {
  const clean = toCourseSlug(base) || 'item';
  let candidate = clean;
  let idx = 2;
  while (existingSlugs.has(candidate)) {
    candidate = `${clean}-${idx}`;
    idx += 1;
  }
  return candidate;
};

export const computeCurriculumStats = (modules = []) => {
  let totalLessons = 0;
  let videoLessons = 0;
  let readingLessons = 0;
  let quizLessons = 0;
  let projectLessons = 0;
  let totalMinutes = 0;
  let emptyModules = 0;
  let lessonsMissingMetadata = 0;
  let draftModules = 0;
  let publishedModules = 0;
  let draftLessons = 0;
  let publishedLessons = 0;

  for (const mod of modules) {
    if ((mod.status || 'published') === 'draft') draftModules += 1;
    else publishedModules += 1;

    const lessons = Array.isArray(mod.lessons) ? mod.lessons : [];
    if (lessons.length === 0) emptyModules += 1;

    for (const l of lessons) {
      totalLessons += 1;
      if (l.lesson_type === 'video') videoLessons += 1;
      if (l.lesson_type === 'reading') readingLessons += 1;
      if (l.lesson_type === 'quiz') quizLessons += 1;
      if (l.lesson_type === 'project') projectLessons += 1;

      if ((l.publication_status || 'published') === 'draft') draftLessons += 1;
      else publishedLessons += 1;

      const durText = l.estimated_duration || l.duration || '';
      totalMinutes += parseDurationMinutes(durText);

      if (!l.title?.trim() || !(l.short_description || l.description || '').trim() || !durText.trim()) {
        lessonsMissingMetadata += 1;
      }
    }
  }

  const completenessScore =
    modules.length === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            100,
            Math.round(
              ((modules.length - emptyModules) / modules.length) * 50 +
                (totalLessons > 0
                  ? ((totalLessons - lessonsMissingMetadata) / totalLessons) * 50
                  : 0)
            )
          )
        );

  return {
    totalModules: modules.length,
    totalLessons,
    videoLessons,
    readingLessons,
    quizLessons,
    projectLessons,
    totalMinutes,
    estimatedDurationLabel: formatMinutesLabel(totalMinutes),
    emptyModules,
    lessonsMissingMetadata,
    draftModules,
    publishedModules,
    draftLessons,
    publishedLessons,
    completenessScore,
  };
};

export const validateCurriculumData = (modules = []) => {
  const issues = [];
  if (!modules || modules.length === 0) {
    issues.push({
      scope: 'course',
      message: 'Course has no modules yet. Add at least one module before publishing.',
    });
    return { valid: false, issues };
  }

  const seenModSlugs = new Set();
  const seenLessonSlugs = new Set();

  for (const mod of modules) {
    if (!mod.title?.trim()) {
      issues.push({
        scope: 'module',
        moduleId: mod.id,
        message: 'A module is missing a title.',
      });
    }
    if (mod.slug?.trim()) {
      const s = mod.slug.trim().toLowerCase();
      if (seenModSlugs.has(s)) {
        issues.push({
          scope: 'module',
          moduleId: mod.id,
          message: `Duplicate module slug "${mod.slug}" in "${mod.title || 'Untitled Module'}".`,
        });
      }
      seenModSlugs.add(s);
    }

    const lessons = Array.isArray(mod.lessons) ? mod.lessons : [];
    if (lessons.length === 0) {
      issues.push({
        scope: 'module',
        moduleId: mod.id,
        message: `Module "${mod.title || 'Untitled Module'}" has no lessons.`,
      });
    }

    for (const l of lessons) {
      if (!l.title?.trim()) {
        issues.push({
          scope: 'lesson',
          moduleId: mod.id,
          lessonId: l.id,
          message: `A lesson in "${mod.title || 'Untitled Module'}" is missing a title.`,
        });
      }
      if (!l.module_id) {
        issues.push({
          scope: 'lesson',
          moduleId: mod.id,
          lessonId: l.id,
          message: `Lesson "${l.title || 'Untitled'}" is missing a module association.`,
        });
      }
      if (!VALID_LESSON_TYPE_SET.has(l.lesson_type)) {
        issues.push({
          scope: 'lesson',
          moduleId: mod.id,
          lessonId: l.id,
          message: `Lesson "${l.title || 'Untitled'}" has an unsupported lesson type.`,
        });
      }
      if (l.slug?.trim()) {
        const ls = l.slug.trim().toLowerCase();
        if (seenLessonSlugs.has(ls)) {
          issues.push({
            scope: 'lesson',
            moduleId: mod.id,
            lessonId: l.id,
            message: `Duplicate lesson slug "${l.slug}" on "${l.title || 'Untitled'}".`,
          });
        }
        seenLessonSlugs.add(ls);
      }
      const dur = l.estimated_duration || l.duration || '';
      if (dur && parseDurationMinutes(dur) <= 0) {
        issues.push({
          scope: 'lesson',
          moduleId: mod.id,
          lessonId: l.id,
          message: `Lesson "${l.title || 'Untitled'}" has an invalid duration ("${dur}").`,
        });
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
  };
};

export const courseCurriculumService = {
  // ==========================================================================
  // CURRICULUM AGGREGATE OPERATIONS
  // ==========================================================================
  async getCourseCurriculum(courseId) {
    const { data, error } = await supabase
      .from('course_modules')
      .select('*, lessons:course_lessons(*)')
      .eq('course_id', courseId)
      .order('display_order', { ascending: true });

    if (error) return { data: [], error };

    const modules = (data || []).map((mod) => ({
      ...mod,
      lessons: (mod.lessons || []).sort(
        (a, b) => (a.display_order || 0) - (b.display_order || 0)
      ),
    }));

    return { data: modules, error: null };
  },

  async getCurriculumStatistics(courseId) {
    const { data, error } = await this.getCourseCurriculum(courseId);
    if (error) return { stats: computeCurriculumStats([]), error };
    return { stats: computeCurriculumStats(data), error: null };
  },

  async validateCurriculum(courseId) {
    const { data, error } = await this.getCourseCurriculum(courseId);
    if (error) {
      return {
        valid: false,
        issues: [{ scope: 'course', message: error.message || 'Could not load curriculum.' }],
        error,
      };
    }
    return { ...validateCurriculumData(data), error: null };
  },

  // ==========================================================================
  // MODULE OPERATIONS
  // ==========================================================================
  async getCourseModules(courseId) {
    return this.getCourseCurriculum(courseId);
  },

  async createModule(courseId, moduleData) {
    const { data: existing } = await supabase
      .from('course_modules')
      .select('slug, display_order')
      .eq('course_id', courseId);

    const slugs = new Set((existing || []).map((m) => m.slug).filter(Boolean));
    const maxOrder = (existing || []).reduce((acc, m) => Math.max(acc, m.display_order || 0), 0);

    const payload = {
      course_id: courseId,
      title: (moduleData.title || '').trim(),
      slug: buildUniqueSlug(moduleData.slug || moduleData.title || 'module', slugs),
      description: (moduleData.description || '').trim(),
      detailed_description: (moduleData.detailed_description || '').trim(),
      learning_objectives: Array.isArray(moduleData.learning_objectives)
        ? moduleData.learning_objectives
        : [],
      estimated_duration: (moduleData.estimated_duration || '').trim() || null,
      display_order: moduleData.display_order ?? maxOrder + 1,
      status: moduleData.status || 'published',
      is_required: moduleData.is_required ?? true,
      unlock_after_previous: moduleData.unlock_after_previous ?? false,
    };

    const { data, error } = await supabase
      .from('course_modules')
      .insert([payload])
      .select('*')
      .single();

    if (error) return { data: null, error };
    return { data: { ...data, lessons: [] }, error: null };
  },

  async updateModule(moduleId, moduleData) {
    const patch = {
      ...(moduleData.title !== undefined ? { title: moduleData.title.trim() } : {}),
      ...(moduleData.slug !== undefined ? { slug: toCourseSlug(moduleData.slug) || null } : {}),
      ...(moduleData.description !== undefined ? { description: moduleData.description } : {}),
      ...(moduleData.detailed_description !== undefined
        ? { detailed_description: moduleData.detailed_description }
        : {}),
      ...(moduleData.learning_objectives !== undefined
        ? { learning_objectives: moduleData.learning_objectives }
        : {}),
      ...(moduleData.estimated_duration !== undefined
        ? { estimated_duration: moduleData.estimated_duration?.trim() || null }
        : {}),
      ...(moduleData.status !== undefined ? { status: moduleData.status } : {}),
      ...(moduleData.is_required !== undefined ? { is_required: Boolean(moduleData.is_required) } : {}),
      ...(moduleData.unlock_after_previous !== undefined
        ? { unlock_after_previous: Boolean(moduleData.unlock_after_previous) }
        : {}),
    };

    return supabase.from('course_modules').update(patch).eq('id', moduleId).select('*').single();
  },

  async duplicateModule(moduleId) {
    const { data: sourceMod, error: modErr } = await supabase
      .from('course_modules')
      .select('*, lessons:course_lessons(*)')
      .eq('id', moduleId)
      .single();

    if (modErr || !sourceMod) {
      return { data: null, error: modErr || new Error('Module not found.') };
    }

    const { data: siblingMods } = await supabase
      .from('course_modules')
      .select('slug, display_order')
      .eq('course_id', sourceMod.course_id);

    const modSlugs = new Set((siblingMods || []).map((m) => m.slug).filter(Boolean));
    const maxOrder = (siblingMods || []).reduce(
      (acc, m) => Math.max(acc, m.display_order || 0),
      0
    );

    const newModPayload = {
      course_id: sourceMod.course_id,
      title: `${sourceMod.title} (Copy)`,
      slug: buildUniqueSlug(`${sourceMod.slug || sourceMod.title}-copy`, modSlugs),
      description: sourceMod.description || '',
      detailed_description: sourceMod.detailed_description || '',
      learning_objectives: Array.isArray(sourceMod.learning_objectives)
        ? sourceMod.learning_objectives
        : [],
      estimated_duration: sourceMod.estimated_duration || null,
      display_order: maxOrder + 1,
      status: 'draft',
      is_required: sourceMod.is_required ?? true,
      unlock_after_previous: sourceMod.unlock_after_previous ?? false,
    };

    const { data: createdMod, error: createModErr } = await supabase
      .from('course_modules')
      .insert([newModPayload])
      .select('*')
      .single();

    if (createModErr || !createdMod) {
      return { data: null, error: createModErr };
    }

    const sourceLessons = (sourceMod.lessons || []).sort(
      (a, b) => (a.display_order || 0) - (b.display_order || 0)
    );

    let createdLessons = [];
    if (sourceLessons.length > 0) {
      const lessonInserts = sourceLessons.map((l, idx) => ({
        module_id: createdMod.id,
        title: l.title,
        slug: `${toCourseSlug(l.slug || l.title)}-copy-${idx + 1}`,
        description: l.description || '',
        short_description: l.short_description || '',
        lesson_type: l.lesson_type || 'reading',
        duration: l.duration || null,
        estimated_duration: l.estimated_duration || l.duration || null,
        display_order: idx + 1,
        publication_status: l.publication_status || 'published',
        is_free_preview: Boolean(l.is_free_preview),
        is_required: l.is_required ?? true,
      }));

      const { data: insertedLessons, error: insErr } = await supabase
        .from('course_lessons')
        .insert(lessonInserts)
        .select('*');

      if (!insErr && insertedLessons) {
        createdLessons = insertedLessons.sort(
          (a, b) => (a.display_order || 0) - (b.display_order || 0)
        );
      }
    }

    return {
      data: { ...createdMod, lessons: createdLessons },
      error: null,
    };
  },

  async checkModuleDependencies(moduleId) {
    const { data: lessons } = await supabase
      .from('course_lessons')
      .select('id, title')
      .eq('module_id', moduleId);

    const lessonIds = (lessons || []).map((l) => l.id);
    if (lessonIds.length === 0) {
      return { lessonCount: 0, progressCount: 0 };
    }

    const { count: progressCount } = await supabase
      .from('student_lesson_progress')
      .select('id', { count: 'exact', head: true })
      .in('lesson_id', lessonIds);

    return {
      lessonCount: lessonIds.length,
      progressCount: progressCount || 0,
    };
  },

  async deleteModule(moduleId) {
    const deps = await this.checkModuleDependencies(moduleId);
    if (deps.progressCount > 0) {
      return {
        blocked: true,
        error: new Error(
          `Cannot delete this module because ${deps.progressCount} student progress record(s) exist across its lessons. Set the module status to Draft instead to preserve student history.`
        ),
      };
    }

    const { error } = await supabase.from('course_modules').delete().eq('id', moduleId);
    return { blocked: false, error };
  },

  async reorderModules(courseId, orderedModuleIds) {
    const { error } = await supabase.rpc('reorder_course_modules', {
      p_course_id: courseId,
      p_ordered_module_ids: orderedModuleIds,
    });
    return { error };
  },

  // ==========================================================================
  // LESSON OPERATIONS
  // ==========================================================================
  async getModuleLessons(moduleId) {
    return supabase
      .from('course_lessons')
      .select('*')
      .eq('module_id', moduleId)
      .order('display_order', { ascending: true });
  },

  async createLesson(moduleId, lessonData) {
    const { data: existing } = await supabase
      .from('course_lessons')
      .select('slug, display_order')
      .eq('module_id', moduleId);

    const slugs = new Set((existing || []).map((l) => l.slug).filter(Boolean));
    const maxOrder = (existing || []).reduce((acc, l) => Math.max(acc, l.display_order || 0), 0);

    const dur = (lessonData.estimated_duration || lessonData.duration || '').trim() || null;
    const shortDesc = (lessonData.short_description || lessonData.description || '').trim();

    const payload = {
      module_id: moduleId,
      title: (lessonData.title || '').trim(),
      slug: buildUniqueSlug(lessonData.slug || lessonData.title || 'lesson', slugs),
      short_description: shortDesc,
      description: shortDesc,
      lesson_type: VALID_LESSON_TYPE_SET.has(lessonData.lesson_type)
        ? lessonData.lesson_type
        : 'reading',
      estimated_duration: dur,
      duration: dur,
      display_order: lessonData.display_order ?? maxOrder + 1,
      publication_status: lessonData.publication_status || 'published',
      is_free_preview: Boolean(lessonData.is_free_preview),
      is_required: lessonData.is_required ?? true,
    };

    return supabase.from('course_lessons').insert([payload]).select('*').single();
  },

  async updateLesson(lessonId, lessonData) {
    const dur =
      lessonData.estimated_duration !== undefined || lessonData.duration !== undefined
        ? (lessonData.estimated_duration ?? lessonData.duration ?? '').trim() || null
        : undefined;

    const shortDesc =
      lessonData.short_description !== undefined
        ? lessonData.short_description
        : lessonData.description;

    const patch = {
      ...(lessonData.title !== undefined ? { title: lessonData.title.trim() } : {}),
      ...(lessonData.slug !== undefined ? { slug: toCourseSlug(lessonData.slug) || null } : {}),
      ...(shortDesc !== undefined ? { short_description: shortDesc, description: shortDesc } : {}),
      ...(lessonData.lesson_type !== undefined && VALID_LESSON_TYPE_SET.has(lessonData.lesson_type)
        ? { lesson_type: lessonData.lesson_type }
        : {}),
      ...(dur !== undefined ? { estimated_duration: dur, duration: dur } : {}),
      ...(lessonData.publication_status !== undefined
        ? { publication_status: lessonData.publication_status }
        : {}),
      ...(lessonData.is_free_preview !== undefined
        ? { is_free_preview: Boolean(lessonData.is_free_preview) }
        : {}),
      ...(lessonData.is_required !== undefined
        ? { is_required: Boolean(lessonData.is_required) }
        : {}),
      ...(lessonData.module_id !== undefined ? { module_id: lessonData.module_id } : {}),
    };

    return supabase.from('course_lessons').update(patch).eq('id', lessonId).select('*').single();
  },

  async duplicateLesson(lessonId) {
    const { data: source, error: fetchErr } = await supabase
      .from('course_lessons')
      .select('*')
      .eq('id', lessonId)
      .single();

    if (fetchErr || !source) {
      return { data: null, error: fetchErr || new Error('Lesson not found.') };
    }

    const { data: siblings } = await supabase
      .from('course_lessons')
      .select('slug, display_order')
      .eq('module_id', source.module_id);

    const slugs = new Set((siblings || []).map((l) => l.slug).filter(Boolean));
    const maxOrder = (siblings || []).reduce((acc, l) => Math.max(acc, l.display_order || 0), 0);

    const payload = {
      module_id: source.module_id,
      title: `${source.title} (Copy)`,
      slug: buildUniqueSlug(`${source.slug || source.title}-copy`, slugs),
      short_description: source.short_description || source.description || '',
      description: source.description || source.short_description || '',
      lesson_type: source.lesson_type || 'reading',
      estimated_duration: source.estimated_duration || source.duration || null,
      duration: source.duration || source.estimated_duration || null,
      display_order: maxOrder + 1,
      publication_status: 'draft',
      is_free_preview: Boolean(source.is_free_preview),
      is_required: source.is_required ?? true,
    };

    return supabase.from('course_lessons').insert([payload]).select('*').single();
  },

  async deleteLesson(lessonId) {
    const { count: progressCount } = await supabase
      .from('student_lesson_progress')
      .select('id', { count: 'exact', head: true })
      .eq('lesson_id', lessonId);

    if ((progressCount || 0) > 0) {
      return {
        blocked: true,
        error: new Error(
          `Cannot delete this lesson because ${progressCount} student progress record(s) exist. Set its status to Draft instead to preserve student history.`
        ),
      };
    }

    const { error } = await supabase.from('course_lessons').delete().eq('id', lessonId);
    return { blocked: false, error };
  },

  async moveLesson(lessonId, targetModuleId) {
    const { data: targetLessons } = await supabase
      .from('course_lessons')
      .select('id')
      .eq('module_id', targetModuleId)
      .order('display_order', { ascending: true });

    const orderedIds = (targetLessons || []).map((l) => l.id).filter((id) => id !== lessonId);
    orderedIds.push(lessonId);

    return this.reorderLessons(targetModuleId, orderedIds);
  },

  async reorderLessons(moduleId, orderedLessonIds) {
    const { error } = await supabase.rpc('reorder_module_lessons', {
      p_module_id: moduleId,
      p_ordered_lesson_ids: orderedLessonIds,
    });
    return { error };
  },
};
