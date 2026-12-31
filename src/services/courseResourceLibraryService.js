import { supabase } from '../admin/services/supabase';

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

const EXT_CATEGORY_MAP = {
  pdf: 'pdf',
  doc: 'document',
  docx: 'document',
  txt: 'document',
  csv: 'document',
  xls: 'document',
  xlsx: 'document',
  ppt: 'presentation',
  pptx: 'presentation',
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  webp: 'image',
  mp3: 'audio',
  wav: 'audio',
  m4a: 'audio',
  ogg: 'audio',
  mp4: 'video',
  webm: 'video',
  zip: 'archive',
  html: 'code',
  css: 'code',
  js: 'code',
  json: 'code',
  py: 'code',
  java: 'code',
  cpp: 'code',
  sql: 'code',
  md: 'code',
  ipynb: 'code',
};

const BLOCKED_EXECUTABLE_EXT = new Set([
  'exe', 'bat', 'cmd', 'sh', 'msi', 'dll', 'scr', 'ps1', 'vbs', 'jar', 'com',
]);

export const RESOURCE_CATEGORIES = [
  { key: 'all', label: 'All Resources' },
  { key: 'pdf', label: 'PDFs' },
  { key: 'document', label: 'Documents' },
  { key: 'presentation', label: 'Presentations' },
  { key: 'image', label: 'Images' },
  { key: 'audio', label: 'Audio' },
  { key: 'video', label: 'Videos' },
  { key: 'code', label: 'Code Files' },
  { key: 'archive', label: 'Archives' },
  { key: 'other', label: 'Other Files' },
];

export const validateResourceFile = (file) => {
  if (!file) return { valid: false, error: 'No file selected.' };
  if (file.size === 0) return { valid: false, error: 'Empty files cannot be uploaded.' };
  if (file.size > MAX_FILE_BYTES) {
    return { valid: false, error: `"${file.name}" exceeds the 25 MB limit.` };
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!ext || BLOCKED_EXECUTABLE_EXT.has(ext) || !EXT_CATEGORY_MAP[ext]) {
    return {
      valid: false,
      error: `Unsupported or disallowed file type ".${ext || 'unknown'}".`,
    };
  }
  return { valid: true, ext, category: EXT_CATEGORY_MAP[ext] };
};

const toSafeDisplayTitle = (filename) =>
  String(filename || 'Resource')
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();

const mapCategoryToLessonResourceType = (category) => {
  if (category === 'pdf') return 'pdf';
  if (category === 'presentation') return 'presentation';
  if (category === 'archive') return 'zip';
  if (category === 'code') return 'code';
  return 'document';
};

export const courseResourceLibraryService = {
  // ==========================================================================
  // LIBRARY QUERIES & STATISTICS
  // ==========================================================================
  async getResources(
    {
      search = '',
      category = 'all',
      folderId = 'all',
      visibility = '',
      tag = '',
      includeArchived = false,
      sortBy = 'date_desc',
    } = {},
    { page = 1, pageSize = 24 } = {}
  ) {
    let query = supabase
      .from('resource_assets')
      .select('*, folder:resource_folders(id, name)', { count: 'exact' });

    if (!includeArchived) {
      query = query.is('archived_at', null);
    }
    if (category && category !== 'all') {
      query = query.eq('category', category);
    }
    if (folderId === 'root') {
      query = query.is('folder_id', null);
    } else if (folderId && folderId !== 'all') {
      query = query.eq('folder_id', folderId);
    }
    if (visibility) {
      query = query.eq('visibility', visibility);
    }
    if (search && search.trim()) {
      const term = search.trim().replace(/,/g, ' ');
      query = query.or(
        `title.ilike.%${term}%,original_filename.ilike.%${term}%,description.ilike.%${term}%`
      );
    }

    if (sortBy === 'name_asc') query = query.order('title', { ascending: true });
    else if (sortBy === 'size_desc') query = query.order('file_size_bytes', { ascending: false });
    else if (sortBy === 'type_asc') query = query.order('file_type', { ascending: true });
    else query = query.order('created_at', { ascending: false });

    const from = Math.max(0, (page - 1) * pageSize);
    const to = from + pageSize - 1;
    const { data, count, error } = await query.range(from, to);

    if (error) return { data: [], totalCount: 0, error };

    let items = data || [];
    if (tag && tag.trim()) {
      const tLow = tag.trim().toLowerCase();
      items = items.filter(
        (r) =>
          Array.isArray(r.tags) &&
          r.tags.some((tg) => String(tg).toLowerCase().includes(tLow))
      );
    }

    return { data: items, totalCount: count ?? items.length, error: null };
  },

  async getResourceById(resourceId) {
    const { data, error } = await supabase
      .from('resource_assets')
      .select('*, folder:resource_folders(id, name)')
      .eq('id', resourceId)
      .single();
    return { data, error };
  },

  async getResourceStatistics() {
    const { data, error } = await supabase
      .from('resource_assets')
      .select('id, file_size_bytes, created_at, archived_at');

    if (error) {
      return { totalResources: 0, totalBytes: 0, recentUploads: 0, error };
    }

    const active = (data || []).filter((r) => !r.archived_at);
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const totalBytes = active.reduce((acc, r) => acc + Number(r.file_size_bytes || 0), 0);
    const recentUploads = active.filter(
      (r) => r.created_at && new Date(r.created_at).getTime() >= sevenDaysAgo
    ).length;

    return {
      totalResources: active.length,
      totalBytes,
      recentUploads,
      error: null,
    };
  },

  // ==========================================================================
  // UPLOAD & VALIDATION
  // ==========================================================================
  async checkDuplicateFilename(filename) {
    const { data } = await supabase
      .from('resource_assets')
      .select('id, title')
      .eq('original_filename', filename)
      .is('archived_at', null)
      .limit(1);
    return Array.isArray(data) && data.length > 0 ? data[0] : null;
  },

  async uploadResource(file, metadata = {}, userId = null) {
    const check = validateResourceFile(file);
    if (!check.valid) {
      return { data: null, error: new Error(check.error) };
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `library/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${cleanName}`;

    const { error: upErr } = await supabase.storage
      .from('lesson-resources')
      .upload(storagePath, file, { upsert: false });

    if (upErr) return { data: null, error: upErr };

    const payload = {
      title: (metadata.title || toSafeDisplayTitle(file.name)).trim(),
      original_filename: file.name,
      description: (metadata.description || '').trim(),
      category: metadata.category || check.category,
      file_type: check.ext,
      mime_type: file.type || '',
      file_size_bytes: file.size,
      storage_path: storagePath,
      folder_id: metadata.folder_id || null,
      tags: Array.isArray(metadata.tags) ? metadata.tags : [],
      visibility: metadata.visibility || 'course_restricted',
      uploaded_by: userId || null,
    };

    const { data, error } = await supabase
      .from('resource_assets')
      .insert([payload])
      .select('*, folder:resource_folders(id, name)')
      .single();

    if (error) {
      await supabase.storage.from('lesson-resources').remove([storagePath]);
      return { data: null, error };
    }

    return { data, error: null };
  },

  // ==========================================================================
  // METADATA & TAGGING
  // ==========================================================================
  async updateResourceMetadata(resourceId, metadata) {
    const patch = {
      ...(metadata.title !== undefined ? { title: metadata.title.trim() } : {}),
      ...(metadata.description !== undefined ? { description: metadata.description } : {}),
      ...(metadata.category !== undefined ? { category: metadata.category } : {}),
      ...(metadata.visibility !== undefined ? { visibility: metadata.visibility } : {}),
      ...(metadata.folder_id !== undefined ? { folder_id: metadata.folder_id || null } : {}),
      ...(metadata.tags !== undefined ? { tags: metadata.tags } : {}),
    };

    return supabase
      .from('resource_assets')
      .update(patch)
      .eq('id', resourceId)
      .select('*, folder:resource_folders(id, name)')
      .single();
  },

  async renameResource(resourceId, title) {
    return this.updateResourceMetadata(resourceId, { title });
  },

  async updateResourceTags(resourceId, tags) {
    return this.updateResourceMetadata(resourceId, { tags });
  },

  // ==========================================================================
  // FOLDERS
  // ==========================================================================
  async getFolders() {
    return supabase
      .from('resource_folders')
      .select('*')
      .order('name', { ascending: true });
  },

  async createFolder({ name, parent_id = null }, userId = null) {
    return supabase
      .from('resource_folders')
      .insert([{ name: name.trim(), parent_id: parent_id || null, created_by: userId || null }])
      .select('*')
      .single();
  },

  async updateFolder(folderId, { name }) {
    return supabase
      .from('resource_folders')
      .update({ name: name.trim(), updated_at: new Date().toISOString() })
      .eq('id', folderId)
      .select('*')
      .single();
  },

  async moveResourceToFolder(resourceId, folderId) {
    return this.updateResourceMetadata(resourceId, { folder_id: folderId || null });
  },

  async deleteFolder(folderId) {
    const [{ count: childFolders }, { count: assetCount }] = await Promise.all([
      supabase
        .from('resource_folders')
        .select('id', { count: 'exact', head: true })
        .eq('parent_id', folderId),
      supabase
        .from('resource_assets')
        .select('id', { count: 'exact', head: true })
        .eq('folder_id', folderId),
    ]);

    if ((childFolders || 0) > 0 || (assetCount || 0) > 0) {
      return {
        error: new Error('Folder is not empty. Move or delete its contents before removing it.'),
      };
    }
    return supabase.from('resource_folders').delete().eq('id', folderId);
  },

  // ==========================================================================
  // LESSON RELATIONSHIPS & REUSE
  // ==========================================================================
  async getResourceUsage(resourceId) {
    const { data, error } = await supabase
      .from('lesson_resources')
      .select(
        'id, lesson_id, title, lesson:course_lessons(id, title, module:course_modules(id, title, course:courses(id, title, slug)))'
      )
      .eq('asset_id', resourceId);
    return { data: data || [], error };
  },

  async getLessonResources(lessonId) {
    return supabase
      .from('lesson_resources')
      .select('*')
      .eq('lesson_id', lessonId)
      .order('display_order', { ascending: true });
  },

  async attachResourceToLesson(resourceId, lessonId) {
    const { data: asset, error: assetErr } = await this.getResourceById(resourceId);
    if (assetErr || !asset) {
      return { data: null, error: assetErr || new Error('Resource asset not found.') };
    }

    const { data: existing } = await supabase
      .from('lesson_resources')
      .select('id')
      .eq('lesson_id', lessonId)
      .eq('asset_id', resourceId)
      .maybeSingle();

    if (existing) {
      return { data: existing, error: null, alreadyAttached: true };
    }

    const payload = {
      lesson_id: lessonId,
      asset_id: asset.id,
      title: asset.title,
      description: asset.description || '',
      resource_type: mapCategoryToLessonResourceType(asset.category),
      file_url: asset.storage_path,
      storage_path: asset.storage_path,
      file_size_bytes: asset.file_size_bytes,
      display_order: 1,
      is_published: true,
    };

    return supabase.from('lesson_resources').insert([payload]).select('*').single();
  },

  async detachResourceFromLesson(lessonResourceId) {
    // Only deletes the attachment row; never deletes the underlying resource_asset or storage file
    return supabase.from('lesson_resources').delete().eq('id', lessonResourceId);
  },

  // ==========================================================================
  // LIFECYCLE (REPLACE, ARCHIVE, RESTORE, SAFE DELETE, BULK)
  // ==========================================================================
  async replaceResource(resourceId, file) {
    const check = validateResourceFile(file);
    if (!check.valid) return { data: null, error: new Error(check.error) };

    const { data: existing, error: fetchErr } = await this.getResourceById(resourceId);
    if (fetchErr || !existing) {
      return { data: null, error: fetchErr || new Error('Resource not found.') };
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const newPath = `library/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${cleanName}`;

    const { error: upErr } = await supabase.storage
      .from('lesson-resources')
      .upload(newPath, file, { upsert: false });

    if (upErr) return { data: null, error: upErr };

    const { data: updated, error: updErr } = await supabase
      .from('resource_assets')
      .update({
        original_filename: file.name,
        file_type: check.ext,
        mime_type: file.type || '',
        file_size_bytes: file.size,
        category: check.category,
        storage_path: newPath,
      })
      .eq('id', resourceId)
      .select('*, folder:resource_folders(id, name)')
      .single();

    if (updErr) {
      await supabase.storage.from('lesson-resources').remove([newPath]);
      return { data: null, error: updErr };
    }

    // Keep all linked lesson attachments pointing to the new version-safe storage path
    await supabase
      .from('lesson_resources')
      .update({
        storage_path: newPath,
        file_url: newPath,
        file_size_bytes: file.size,
      })
      .eq('asset_id', resourceId);

    // Clean up old file if safe
    if (existing.storage_path && existing.storage_path !== newPath) {
      await supabase.storage.from('lesson-resources').remove([existing.storage_path]);
    }

    return { data: updated, error: null };
  },

  async archiveResource(resourceId) {
    return supabase
      .from('resource_assets')
      .update({ archived_at: new Date().toISOString() })
      .eq('id', resourceId)
      .select('*')
      .single();
  },

  async restoreResource(resourceId) {
    return supabase
      .from('resource_assets')
      .update({ archived_at: null })
      .eq('id', resourceId)
      .select('*')
      .single();
  },

  async deleteResource(resourceId) {
    const { data: usage } = await this.getResourceUsage(resourceId);
    if (usage.length > 0) {
      return {
        blocked: true,
        usage,
        error: new Error(
          `Cannot delete this resource because it is attached to ${usage.length} lesson(s). Detach it from those lessons first.`
        ),
      };
    }

    const { data: asset } = await this.getResourceById(resourceId);
    if (asset?.storage_path) {
      await supabase.storage.from('lesson-resources').remove([asset.storage_path]);
    }

    const { error } = await supabase.from('resource_assets').delete().eq('id', resourceId);
    return { blocked: false, error };
  },

  async bulkMoveToFolder(resourceIds, folderId) {
    const results = await Promise.all(
      resourceIds.map((id) => this.moveResourceToFolder(id, folderId))
    );
    const failed = results.filter((r) => r.error).length;
    return { succeeded: resourceIds.length - failed, failed };
  },

  async bulkArchive(resourceIds) {
    const results = await Promise.all(resourceIds.map((id) => this.archiveResource(id)));
    const failed = results.filter((r) => r.error).length;
    return { succeeded: resourceIds.length - failed, failed };
  },

  async bulkDelete(resourceIds) {
    let succeeded = 0;
    let failed = 0;
    for (const id of resourceIds) {
      const res = await this.deleteResource(id);
      if (res.error) failed += 1;
      else succeeded += 1;
    }
    return { succeeded, failed };
  },

  async getAuthorizedResourceUrl(resource) {
    if (!resource?.storage_path) return { url: null, error: null };
    const { data, error } = await supabase.storage
      .from('lesson-resources')
      .createSignedUrl(resource.storage_path, 300);
    return { url: data?.signedUrl || null, error };
  },
};
