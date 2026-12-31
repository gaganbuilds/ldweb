import DOMPurify from 'dompurify';
import { supabase } from '../admin/services/supabase';

const MAX_ASSET_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const ALLOWED_SUBTITLE_EXT = new Set(['vtt', 'srt']);
const ALLOWED_PRESENTATION_EXT = new Set(['pdf', 'ppt', 'pptx']);

export const isValidHttpUrl = (raw) => {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
};

const APPROVED_IFRAME_HOSTS = [
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
];

export const sanitizeLessonHtml = (rawHtml) => {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  DOMPurify.addHook('uponSanitizeElement', (node, data) => {
    if (data.tagName === 'iframe') {
      const src = node.getAttribute('src') || '';
      try {
        const parsed = new URL(src);
        if (parsed.protocol !== 'https:' || !APPROVED_IFRAME_HOSTS.includes(parsed.hostname)) {
          node.parentNode?.removeChild(node);
        }
      } catch {
        node.parentNode?.removeChild(node);
      }
    }
  });

  const clean = DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's', 'del',
      'sup', 'sub', 'span', 'div', 'blockquote', 'pre', 'code',
      'ul', 'ol', 'li',
      'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'colgroup', 'col',
      'figure', 'figcaption', 'img', 'a', 'iframe',
    ],
    ALLOWED_ATTR: [
      'href', 'target', 'rel', 'src', 'alt', 'title', 'width', 'height',
      'style', 'class', 'colspan', 'rowspan', 'align', 'allow', 'allowfullscreen',
    ],
    ALLOW_DATA_ATTR: false,
  });

  DOMPurify.removeHook('uponSanitizeElement');
  return clean;
};

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const tiptapNodesToHtml = (nodes = []) =>
  (nodes || [])
    .map((node) => {
      if (node.type === 'text') {
        let txt = escapeHtml(node.text || '');
        for (const m of node.marks || []) {
          if (m.type === 'bold') txt = `<strong>${txt}</strong>`;
          else if (m.type === 'italic') txt = `<em>${txt}</em>`;
          else if (m.type === 'underline') txt = `<u>${txt}</u>`;
          else if (m.type === 'strike') txt = `<s>${txt}</s>`;
          else if (m.type === 'code') txt = `<code>${txt}</code>`;
          else if (m.type === 'link' && m.attrs?.href) {
            txt = `<a href="${escapeHtml(m.attrs.href)}" target="_blank" rel="noopener noreferrer">${txt}</a>`;
          }
        }
        return txt;
      }
      const children = tiptapNodesToHtml(node.content || []);
      if (node.type === 'paragraph') return `<p>${children || '<br />'}</p>`;
      if (node.type === 'heading') {
        const lvl = Math.min(4, Math.max(1, node.attrs?.level || 2));
        return `<h${lvl}>${children}</h${lvl}>`;
      }
      if (node.type === 'bulletList') return `<ul>${children}</ul>`;
      if (node.type === 'orderedList') return `<ol>${children}</ol>`;
      if (node.type === 'listItem') return `<li>${children}</li>`;
      if (node.type === 'blockquote') return `<blockquote>${children}</blockquote>`;
      if (node.type === 'codeBlock') return `<pre><code>${children}</code></pre>`;
      if (node.type === 'hardBreak') return '<br />';
      return children;
    })
    .join('');

export const convertLegacyToHtml = (raw) => {
  const parsed = parseRichContent(raw);
  if (parsed.mode === 'html') return parsed.html || '';
  if (parsed.mode === 'markdown') {
    const md = parsed.markdown || '';
    return md
      .split(/\n{2,}/)
      .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br />')}</p>`)
      .join('');
  }
  if (parsed.mode === 'blocks') {
    return (parsed.blocks || [])
      .map((b) => {
        if (b.type === 'heading') {
          const lvl = Math.min(4, Math.max(1, b.level || 2));
          return `<h${lvl}>${escapeHtml(b.text || '')}</h${lvl}>`;
        }
        if (b.type === 'rich_text') {
          if (b.json?.content) return tiptapNodesToHtml(b.json.content);
          return `<p>${escapeHtml(b.text || '')}</p>`;
        }
        if (b.type === 'code') {
          const lang = b.language ? ` class="language-${escapeHtml(b.language)}"` : '';
          return `<pre${lang}><code>${escapeHtml(b.code || '')}</code></pre>`;
        }
        if (b.type === 'quote') {
          return `<blockquote><p>${escapeHtml(b.text || '')}</p></blockquote>`;
        }
        if (b.type === 'callout' || b.type === 'takeaways') {
          const title = b.title ? `<p><strong>${escapeHtml(b.title)}</strong></p>` : '';
          const body = b.text ? `<p>${escapeHtml(b.text)}</p>` : '';
          const items = Array.isArray(b.items)
            ? `<ul>${b.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul>`
            : '';
          return `<blockquote>${title}${body}${items}</blockquote>`;
        }
        if (b.type === 'image' && b.url) {
          return `<figure><img src="${escapeHtml(b.url)}" alt="${escapeHtml(b.alt || b.caption || '')}" />${
            b.caption ? `<figcaption>${escapeHtml(b.caption)}</figcaption>` : ''
          }</figure>`;
        }
        if (b.type === 'divider') return '<hr />';
        return '';
      })
      .join('\n');
  }
  return '';
};

export const parseRichContent = (raw) => {
  if (!raw) return { mode: 'html', html: '' };
  if (typeof raw === 'object' && raw.format === 'ld-blocks-v1') {
    return { mode: 'blocks', blocks: Array.isArray(raw.blocks) ? raw.blocks : [] };
  }
  if (typeof raw === 'object' && raw.format === 'ld-html-v1') {
    return { mode: 'html', html: raw.html || '' };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('{') && trimmed.includes('"ld-blocks-v1"')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed?.format === 'ld-blocks-v1' && Array.isArray(parsed.blocks)) {
          return { mode: 'blocks', blocks: parsed.blocks };
        }
      } catch {
        // Fall through
      }
    }
    if (trimmed.startsWith('<')) {
      return { mode: 'html', html: raw };
    }
    return { mode: 'markdown', markdown: raw };
  }
  return { mode: 'html', html: '' };
};

export const serializeBlocksContent = (blocks) =>
  JSON.stringify({
    format: 'ld-blocks-v1',
    version: 1,
    blocks: Array.isArray(blocks) ? blocks : [],
  });

export const detectVideoProvider = (url) => {
  if (!url) return 'youtube';
  const low = url.toLowerCase();
  if (low.includes('youtube.com') || low.includes('youtu.be')) return 'youtube';
  if (low.includes('vimeo.com')) return 'vimeo';
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(low)) return 'direct';
  return 'youtube';
};

export const validateLessonContent = (lesson, resources = []) => {
  const errors = [];
  if (!lesson?.title?.trim()) {
    errors.push('Lesson title is required.');
  }

  const type = lesson?.lesson_type || 'reading';

  if (type === 'reading' || type === 'exercise' || type === 'project') {
    const parsed = parseRichContent(lesson?.rich_content);
    let hasContent = false;
    if (parsed.mode === 'html') {
      const plain = String(parsed.html || '').replace(/<[^>]+>/g, '').trim();
      hasContent = plain.length > 0 || /<(img|table|iframe|pre)\b/i.test(parsed.html || '');
    } else if (parsed.mode === 'markdown') {
      hasContent = Boolean(parsed.markdown?.trim());
    } else {
      hasContent = parsed.blocks.length > 0;
    }
    if (!hasContent) {
      errors.push('Add lesson content in the document editor.');
    }
  } else if (type === 'video') {
    if (!lesson?.video_url?.trim()) {
      errors.push('Video URL is required for video lessons.');
    } else if (!isValidHttpUrl(lesson.video_url)) {
      errors.push('Video URL must be a valid http/https URL.');
    }
    const chapters = Array.isArray(lesson?.video_chapters) ? lesson.video_chapters : [];
    for (const ch of chapters) {
      if (!ch.title?.trim()) {
        errors.push('Every video chapter must have a title.');
        break;
      }
      if (!/^\d{1,2}:\d{2}(:\d{2})?$/.test(String(ch.timestamp || '').trim())) {
        errors.push(`Chapter "${ch.title}" has an invalid timestamp (use MM:SS or HH:MM:SS).`);
        break;
      }
    }
  } else if (type === 'pdf') {
    const hasPdf = resources.some((r) => r.resource_type === 'pdf');
    if (!hasPdf && !lesson?.external_url?.trim()) {
      errors.push('Upload a PDF file to this lesson.');
    }
  } else if (type === 'presentation') {
    const hasPres = resources.some(
      (r) => r.resource_type === 'presentation' || r.resource_type === 'pdf'
    );
    if (!hasPres && !lesson?.external_url?.trim()) {
      errors.push('Upload a PDF or PPT/PPTX presentation file.');
    }
  } else if (type === 'external_resource') {
    if (!lesson?.external_url?.trim() || !isValidHttpUrl(lesson.external_url)) {
      errors.push('A valid external http/https URL is required.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    completenessPercent: errors.length === 0 ? 100 : lesson?.title?.trim() ? 50 : 15,
  };
};

export const lessonContentService = {
  async getStudioData(courseId, lessonId) {
    const [courseRes, modRes, resRes] = await Promise.all([
      supabase
        .from('courses')
        .select('id, title, slug, publication_status')
        .eq('id', courseId)
        .single(),
      supabase
        .from('course_modules')
        .select('id, title, display_order, lessons:course_lessons(*)')
        .eq('course_id', courseId)
        .order('display_order', { ascending: true }),
      supabase
        .from('lesson_resources')
        .select('*')
        .eq('lesson_id', lessonId)
        .order('display_order', { ascending: true }),
    ]);

    if (courseRes.error || !courseRes.data) {
      return { data: null, error: courseRes.error || new Error('Course not found.') };
    }

    const modules = (modRes.data || []).map((m) => ({
      ...m,
      lessons: (m.lessons || []).sort(
        (a, b) => (a.display_order || 0) - (b.display_order || 0)
      ),
    }));

    let activeModule = null;
    let activeLesson = null;
    for (const m of modules) {
      const found = m.lessons.find((l) => l.id === lessonId);
      if (found) {
        activeModule = m;
        activeLesson = found;
        break;
      }
    }

    if (!activeLesson) {
      return { data: null, error: new Error('Lesson not found in this course.') };
    }

    return {
      data: {
        course: courseRes.data,
        modules,
        activeModule,
        lesson: activeLesson,
        resources: resRes.data || [],
      },
      error: null,
    };
  },

  async saveLessonContent(lessonId, payload) {
    const dur =
      payload.estimated_duration !== undefined || payload.duration !== undefined
        ? (payload.estimated_duration ?? payload.duration ?? '').trim() || null
        : undefined;

    const patch = {
      ...(payload.title !== undefined ? { title: payload.title.trim() } : {}),
      ...(payload.short_description !== undefined
        ? { short_description: payload.short_description, description: payload.short_description }
        : {}),
      ...(dur !== undefined ? { estimated_duration: dur, duration: dur } : {}),
      ...(payload.publication_status !== undefined
        ? { publication_status: payload.publication_status }
        : {}),
      ...(payload.is_free_preview !== undefined
        ? { is_free_preview: Boolean(payload.is_free_preview) }
        : {}),
      ...(payload.is_required !== undefined
        ? { is_required: Boolean(payload.is_required) }
        : {}),
      ...(payload.rich_content !== undefined ? { rich_content: payload.rich_content } : {}),
      ...(payload.video_url !== undefined ? { video_url: payload.video_url?.trim() || null } : {}),
      ...(payload.video_provider !== undefined ? { video_provider: payload.video_provider } : {}),
      ...(payload.video_title !== undefined ? { video_title: payload.video_title?.trim() || null } : {}),
      ...(payload.video_chapters !== undefined ? { video_chapters: payload.video_chapters } : {}),
      ...(payload.transcript_text !== undefined ? { transcript_text: payload.transcript_text } : {}),
      ...(payload.subtitle_path !== undefined ? { subtitle_path: payload.subtitle_path } : {}),
      ...(payload.external_url !== undefined
        ? { external_url: payload.external_url?.trim() || null }
        : {}),
      ...(payload.quiz_id !== undefined ? { quiz_id: payload.quiz_id || null } : {}),
      ...(payload.exercise_id !== undefined ? { exercise_id: payload.exercise_id || null } : {}),
      ...(payload.project_id !== undefined ? { project_id: payload.project_id || null } : {}),
      ...(payload.content_meta !== undefined ? { content_meta: payload.content_meta } : {}),
    };

    return supabase.from('course_lessons').update(patch).eq('id', lessonId).select('*').single();
  },

  async uploadPrivateAsset(lessonId, file, kind = 'pdf') {
    if (!file) return { storagePath: null, fileSize: 0, error: new Error('No file selected.') };
    if (file.size === 0) return { storagePath: null, fileSize: 0, error: new Error('File is empty.') };
    if (file.size > MAX_ASSET_BYTES) {
      return { storagePath: null, fileSize: 0, error: new Error('File must be 25 MB or less.') };
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (kind === 'pdf' && ext !== 'pdf') {
      return { storagePath: null, fileSize: 0, error: new Error('Only .pdf files are allowed.') };
    }
    if (kind === 'presentation' && !ALLOWED_PRESENTATION_EXT.has(ext)) {
      return {
        storagePath: null,
        fileSize: 0,
        error: new Error('Only .pdf, .ppt, or .pptx files are allowed.'),
      };
    }
    if (kind === 'subtitle' && !ALLOWED_SUBTITLE_EXT.has(ext)) {
      return {
        storagePath: null,
        fileSize: 0,
        error: new Error('Only .vtt or .srt subtitle files are allowed.'),
      };
    }
    if (kind === 'image' && !ALLOWED_IMAGE_TYPES.has(file.type)) {
      return {
        storagePath: null,
        fileSize: 0,
        error: new Error('Only PNG, JPG, WebP, or GIF images are allowed.'),
      };
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const folder =
      kind === 'image'
        ? `images/${lessonId}`
        : kind === 'subtitle'
        ? `subtitles/${lessonId}`
        : `${lessonId}`;
    const storagePath = `${folder}/${Date.now()}-${cleanName}`;

    const { error: upErr } = await supabase.storage
      .from('lesson-resources')
      .upload(storagePath, file, { upsert: true });

    if (upErr) return { storagePath: null, fileSize: 0, error: upErr };
    return { storagePath, fileSize: file.size, ext, error: null };
  },

  async getSignedAssetUrl(storagePath) {
    if (!storagePath) return { url: null, error: null };
    const { data, error } = await supabase.storage
      .from('lesson-resources')
      .createSignedUrl(storagePath, 300);
    return { url: data?.signedUrl || null, error };
  },

  async attachPrimaryFileResource(lessonId, file, resourceType = 'pdf') {
    const up = await this.uploadPrivateAsset(lessonId, file, resourceType);
    if (up.error) return { data: null, error: up.error };

    const payload = {
      lesson_id: lessonId,
      title: file.name,
      description: `${resourceType.toUpperCase()} Lesson Material`,
      resource_type: resourceType === 'presentation' && up.ext === 'pdf' ? 'presentation' : resourceType,
      file_url: up.storagePath,
      storage_path: up.storagePath,
      file_size_bytes: up.fileSize,
      display_order: 1,
      is_published: true,
    };

    return supabase.from('lesson_resources').insert([payload]).select('*').single();
  },

  async deleteResource(resource) {
    if (resource.storage_path) {
      await supabase.storage.from('lesson-resources').remove([resource.storage_path]);
    }
    return supabase.from('lesson_resources').delete().eq('id', resource.id);
  },
};
