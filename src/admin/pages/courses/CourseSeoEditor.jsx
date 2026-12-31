import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Loader2,
  Share2,
  Upload,
  XCircle,
} from 'lucide-react';
import { courseBuilderService, toCourseSlug } from '../../../services/courseBuilderService';

const PUBLIC_COURSE_BASE = 'https://www.learndepthacademy.com/courses';

function isValidHttpUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function getCharCountTone(len, min, max) {
  if (len === 0) return { color: '#64748b', label: 'Empty' };
  if (len < min) return { color: '#b45309', label: 'Too short' };
  if (len > max) return { color: '#b45309', label: 'Too long' };
  return { color: '#046848', label: 'Optimal' };
}

export default function CourseSeoEditor({ form, onFieldChange, autosave, onSaveNow }) {
  const [slugStatus, setSlugStatus] = useState({ checking: false, available: true, checkedSlug: '' });
  const [uploadingField, setUploadingField] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [socialPreviewTab, setSocialPreviewTab] = useState('og');

  const rawSlug = form.slug || '';
  const cleanSlug = toCourseSlug(rawSlug);
  const slugFormatValid = Boolean(cleanSlug) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawSlug);

  useEffect(() => {
    let active = true;
    const candidate = rawSlug.trim();
    if (!candidate || !slugFormatValid) {
      return undefined;
    }

    const timer = setTimeout(async () => {
      if (!active) return;
      setSlugStatus({ checking: true, available: true, checkedSlug: candidate });
      const res = await courseBuilderService.checkSlugAvailable(candidate, form.id);
      if (!active) return;
      setSlugStatus({
        checking: false,
        available: Boolean(res.available),
        checkedSlug: candidate,
      });
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [rawSlug, slugFormatValid, form.id]);

  const effectiveTitle = (form.seo_title || '').trim() || (form.title || '').trim() || 'Untitled Course';
  const effectiveDescription =
    (form.seo_description || '').trim() ||
    (form.short_description || '').trim() ||
    'Explore this practical, industry-aligned course on LearnDepth Academy.';
  const defaultCanonical = `${PUBLIC_COURSE_BASE}/${cleanSlug || 'course-slug'}`;
  const effectiveCanonical = (form.canonical_url || '').trim() || defaultCanonical;

  const effectiveOgTitle = (form.og_title || '').trim() || effectiveTitle;
  const effectiveOgDesc = (form.og_description || '').trim() || effectiveDescription;
  const effectiveOgImage = (form.og_image_url || '').trim() || form.thumbnail_url || '';

  const effectiveTwitterTitle = (form.twitter_title || '').trim() || effectiveOgTitle;
  const effectiveTwitterDesc = (form.twitter_description || '').trim() || effectiveOgDesc;
  const effectiveTwitterImage = (form.twitter_image_url || '').trim() || effectiveOgImage;

  const seoIndex = form.seo_index !== false;
  const seoFollow = form.seo_follow !== false;

  const titleLen = (form.seo_title || '').trim().length;
  const descLen = (form.seo_description || '').trim().length;
  const titleTone = getCharCountTone(titleLen, 30, 60);
  const descTone = getCharCountTone(descLen, 70, 160);

  const validations = useMemo(() => {
    const items = [];

    if (!rawSlug.trim() || !slugFormatValid) {
      items.push({
        level: 'error',
        title: 'Invalid or missing URL slug',
        detail: 'Use lowercase letters, numbers, and hyphens only (e.g. python-full-stack).',
      });
    } else if (!slugStatus.checking && slugStatus.checkedSlug === rawSlug.trim() && !slugStatus.available) {
      items.push({
        level: 'error',
        title: 'Duplicate URL slug',
        detail: `Another course already uses "${rawSlug.trim()}". Choose a unique slug.`,
      });
    }

    if ((form.canonical_url || '').trim() && !isValidHttpUrl(form.canonical_url)) {
      items.push({
        level: 'error',
        title: 'Invalid canonical URL',
        detail: 'Canonical URL must be a valid http:// or https:// URL.',
      });
    }

    if (titleLen === 0) {
      items.push({
        level: 'warning',
        title: 'Missing SEO page title',
        detail: 'Falling back to the course title. Add a dedicated SEO title (30–60 chars).',
      });
    } else if (titleLen < 30 || titleLen > 60) {
      items.push({
        level: 'warning',
        title: titleLen < 30 ? 'SEO title is short' : 'SEO title may truncate in Google',
        detail: `Current length is ${titleLen} characters. Aim for 30–60 characters.`,
      });
    }

    if (descLen === 0) {
      items.push({
        level: 'warning',
        title: 'Missing meta description',
        detail: 'Falling back to short description. Add a 70–160 character meta description.',
      });
    } else if (descLen < 70 || descLen > 160) {
      items.push({
        level: 'warning',
        title: descLen < 70 ? 'Meta description is short' : 'Meta description may truncate',
        detail: `Current length is ${descLen} characters. Aim for 70–160 characters.`,
      });
    }

    if (!effectiveOgImage && !effectiveTwitterImage) {
      items.push({
        level: 'warning',
        title: 'Missing social sharing image',
        detail: 'Add an Open Graph / Twitter image or upload a course thumbnail.',
      });
    }

    if (form.publication_status !== 'published') {
      items.push({
        level: 'info',
        title: `Course is currently ${form.publication_status || 'draft'}`,
        detail: 'Draft, unpublished, and archived courses are never exposed in public SEO metadata.',
      });
    } else if (!seoIndex) {
      items.push({
        level: 'warning',
        title: 'Search engine indexing is disabled (noindex)',
        detail: 'This published course will output <meta name="robots" content="noindex" />.',
      });
    } else if (!seoFollow) {
      items.push({
        level: 'warning',
        title: 'Link following is disabled (nofollow)',
        detail: 'Search engines are instructed not to follow links on this course page.',
      });
    }

    return items;
  }, [
    rawSlug,
    slugFormatValid,
    slugStatus,
    form.canonical_url,
    form.publication_status,
    titleLen,
    descLen,
    effectiveOgImage,
    effectiveTwitterImage,
    seoIndex,
    seoFollow,
  ]);

  const errorCount = validations.filter((v) => v.level === 'error').length;
  const warningCount = validations.filter((v) => v.level === 'warning').length;

  const handleImageUpload = async (field, file) => {
    if (!file) return;
    setUploadError('');
    setUploadingField(field);
    const { url, error } = await courseBuilderService.uploadPresentationImage(file, 'thumbnails');
    setUploadingField('');
    if (error || !url) {
      setUploadError(error?.message || 'Failed to upload social image.');
      return;
    }
    onFieldChange(field, url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header Bar */}
      <div
        className="admin-card"
        style={{
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: 18, color: '#05192d', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Globe size={18} color="#046848" /> Search Engine Optimization & Social Sharing
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
            Configure search metadata, canonical URL, indexing directives, and social sharing cards for the public course page.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {autosave?.status === 'saving' && (
            <span style={{ fontSize: 12.5, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Loader2 size={14} className="admin-spinner" /> Saving...
            </span>
          )}
          {autosave?.status === 'saved' && (
            <span style={{ fontSize: 12.5, color: '#046848', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={14} /> Saved
            </span>
          )}
          {autosave?.status === 'error' && (
            <span style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 600 }}>
              {autosave.errorMessage || 'Save failed'}
            </span>
          )}
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => onSaveNow && onSaveNow()}
            disabled={autosave?.status === 'saving'}
          >
            Save SEO Settings
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="admin-alert error">{uploadError}</div>
      )}

      {/* Two-Column Workspace: Left Form, Right Previews & Validation */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 18,
          alignItems: 'start',
        }}
      >
        {/* LEFT COLUMN — SEO & Social Settings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Basic SEO */}
          <section className="admin-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 4px', fontSize: 16, color: '#05192d' }}>Basic SEO</h3>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              Control how this course appears in Google and other search engines.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label className="admin-label" htmlFor="seo-title" style={{ marginBottom: 0 }}>
                    SEO Page Title
                  </label>
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: titleTone.color }}>
                    {titleLen} / 60 chars ({titleTone.label})
                  </span>
                </div>
                <input
                  id="seo-title"
                  className="admin-input"
                  value={form.seo_title || ''}
                  onChange={(e) => onFieldChange('seo_title', e.target.value)}
                  placeholder={`${form.title || 'Course Title'} | LearnDepth Academy`}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label className="admin-label" htmlFor="seo-description" style={{ marginBottom: 0 }}>
                    Meta Description
                  </label>
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: descTone.color }}>
                    {descLen} / 160 chars ({descTone.label})
                  </span>
                </div>
                <textarea
                  id="seo-description"
                  className="admin-input"
                  rows={3}
                  style={{ resize: 'vertical' }}
                  value={form.seo_description || ''}
                  onChange={(e) => onFieldChange('seo_description', e.target.value)}
                  placeholder="Write a compelling summary (70–160 characters) explaining what learners will master..."
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label className="admin-label" htmlFor="seo-slug" style={{ marginBottom: 0 }}>
                    SEO URL Slug
                  </label>
                  <button
                    type="button"
                    onClick={() => onFieldChange('slug', toCourseSlug(form.slug || form.title))}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#046848',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Normalize slug
                  </button>
                </div>
                <input
                  id="seo-slug"
                  className="admin-input"
                  value={form.slug || ''}
                  onChange={(e) => onFieldChange('slug', e.target.value.toLowerCase())}
                  placeholder="python-full-stack-development"
                />
                <div style={{ marginTop: 4, fontSize: 12, color: '#64748b', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span>URL: {PUBLIC_COURSE_BASE}/{cleanSlug || '...'}</span>
                  {slugStatus.checking ? (
                    <span>Checking availability...</span>
                  ) : !slugFormatValid ? (
                    <span style={{ color: '#dc2626', fontWeight: 600 }}>Invalid slug format</span>
                  ) : slugStatus.checkedSlug === rawSlug.trim() && !slugStatus.available ? (
                    <span style={{ color: '#dc2626', fontWeight: 600 }}>Slug already in use</span>
                  ) : (
                    <span style={{ color: '#046848', fontWeight: 600 }}>Available</span>
                  )}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label className="admin-label" htmlFor="seo-canonical" style={{ marginBottom: 0 }}>
                    Canonical URL
                  </label>
                  <button
                    type="button"
                    onClick={() => onFieldChange('canonical_url', defaultCanonical)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#046848',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Use default URL
                  </button>
                </div>
                <input
                  id="seo-canonical"
                  className="admin-input"
                  value={form.canonical_url || ''}
                  onChange={(e) => onFieldChange('canonical_url', e.target.value)}
                  placeholder={defaultCanonical}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="admin-label" htmlFor="seo-index">
                    Search Engine Indexing
                  </label>
                  <select
                    id="seo-index"
                    className="admin-input"
                    value={seoIndex ? 'index' : 'noindex'}
                    onChange={(e) => onFieldChange('seo_index', e.target.value === 'index')}
                  >
                    <option value="index">Index (Allow search engines)</option>
                    <option value="noindex">No Index (Hide from search)</option>
                  </select>
                </div>

                <div>
                  <label className="admin-label" htmlFor="seo-follow">
                    Follow Links
                  </label>
                  <select
                    id="seo-follow"
                    className="admin-input"
                    value={seoFollow ? 'follow' : 'nofollow'}
                    onChange={(e) => onFieldChange('seo_follow', e.target.value === 'follow')}
                  >
                    <option value="follow">Follow (Crawl outbound links)</option>
                    <option value="nofollow">No Follow (Do not follow links)</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* Social Sharing */}
          <section className="admin-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: '#05192d', display: 'flex', alignItems: 'center', gap: 7 }}>
                <Share2 size={16} color="#046848" /> Social Sharing (Open Graph & Twitter/X)
              </h3>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
              Customize how links look when shared on LinkedIn, Facebook, WhatsApp, and X.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ paddingBottom: 14, borderBottom: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <strong style={{ fontSize: 13, color: '#05192d' }}>Open Graph (LinkedIn / Facebook)</strong>
                <div>
                  <label className="admin-label" htmlFor="og-title">Open Graph Title</label>
                  <input
                    id="og-title"
                    className="admin-input"
                    value={form.og_title || ''}
                    onChange={(e) => onFieldChange('og_title', e.target.value)}
                    placeholder={effectiveTitle}
                  />
                </div>
                <div>
                  <label className="admin-label" htmlFor="og-description">Open Graph Description</label>
                  <textarea
                    id="og-description"
                    className="admin-input"
                    rows={2}
                    value={form.og_description || ''}
                    onChange={(e) => onFieldChange('og_description', e.target.value)}
                    placeholder={effectiveDescription}
                  />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label className="admin-label" htmlFor="og-image" style={{ marginBottom: 0 }}>
                      Open Graph Image URL
                    </label>
                    {form.thumbnail_url && (
                      <button
                        type="button"
                        onClick={() => onFieldChange('og_image_url', form.thumbnail_url)}
                        style={{ background: 'none', border: 'none', color: '#046848', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >
                        Use course thumbnail
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      id="og-image"
                      className="admin-input"
                      value={form.og_image_url || ''}
                      onChange={(e) => onFieldChange('og_image_url', e.target.value)}
                      placeholder={form.thumbnail_url || 'https://...'}
                    />
                    <label className="admin-btn admin-btn-secondary" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      {uploadingField === 'og_image_url' ? <Loader2 size={14} className="admin-spinner" /> : <Upload size={14} />}
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        style={{ display: 'none' }}
                        onChange={(e) => handleImageUpload('og_image_url', e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13, color: '#05192d' }}>Twitter / X Card</strong>
                  <button
                    type="button"
                    onClick={() => {
                      onFieldChange('twitter_title', form.og_title || effectiveTitle);
                      onFieldChange('twitter_description', form.og_description || effectiveDescription);
                      if (effectiveOgImage) onFieldChange('twitter_image_url', effectiveOgImage);
                    }}
                    style={{ background: 'none', border: 'none', color: '#046848', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Copy from Open Graph
                  </button>
                </div>
                <div>
                  <label className="admin-label" htmlFor="tw-title">Twitter/X Card Title</label>
                  <input
                    id="tw-title"
                    className="admin-input"
                    value={form.twitter_title || ''}
                    onChange={(e) => onFieldChange('twitter_title', e.target.value)}
                    placeholder={effectiveOgTitle}
                  />
                </div>
                <div>
                  <label className="admin-label" htmlFor="tw-description">Twitter/X Description</label>
                  <textarea
                    id="tw-description"
                    className="admin-input"
                    rows={2}
                    value={form.twitter_description || ''}
                    onChange={(e) => onFieldChange('twitter_description', e.target.value)}
                    placeholder={effectiveOgDesc}
                  />
                </div>
                <div>
                  <label className="admin-label" htmlFor="tw-image">Twitter/X Image URL</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      id="tw-image"
                      className="admin-input"
                      value={form.twitter_image_url || ''}
                      onChange={(e) => onFieldChange('twitter_image_url', e.target.value)}
                      placeholder={effectiveOgImage || 'https://...'}
                    />
                    <label className="admin-btn admin-btn-secondary" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      {uploadingField === 'twitter_image_url' ? <Loader2 size={14} className="admin-spinner" /> : <Upload size={14} />}
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        style={{ display: 'none' }}
                        onChange={(e) => handleImageUpload('twitter_image_url', e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN — Live Search & Social Previews + Validation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Google Search Preview */}
          <section className="admin-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15.5, color: '#05192d' }}>Google Search Result Preview</h3>
              <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>
                {seoIndex ? 'index' : 'noindex'}, {seoFollow ? 'follow' : 'nofollow'}
              </span>
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: '#004e35',
                    color: '#d5ee69',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  LD
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, color: '#202124', fontWeight: 500 }}>LearnDepth Academy</div>
                  <div style={{ fontSize: 11.5, color: '#4d5156', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {effectiveCanonical}
                  </div>
                </div>
              </div>

              <div
                style={{
                  fontSize: 18,
                  lineHeight: 1.3,
                  color: '#1a0dab',
                  fontWeight: 500,
                  marginBottom: 4,
                  wordBreak: 'break-word',
                }}
              >
                {effectiveTitle.slice(0, 65)}
                {effectiveTitle.length > 65 ? '...' : ''}
              </div>

              <div
                style={{
                  fontSize: 13.5,
                  lineHeight: 1.5,
                  color: '#4d5156',
                  wordBreak: 'break-word',
                }}
              >
                {effectiveDescription.slice(0, 165)}
                {effectiveDescription.length > 165 ? '...' : ''}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 12, color: '#64748b' }}>
              <span>Title: {effectiveTitle.length} chars</span>
              <span>Description: {effectiveDescription.length} chars</span>
            </div>
          </section>

          {/* Social Sharing Preview */}
          <section className="admin-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 15.5, color: '#05192d' }}>Social Sharing Preview</h3>
              <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: 3, borderRadius: 8 }}>
                <button
                  type="button"
                  onClick={() => setSocialPreviewTab('og')}
                  style={{
                    border: 'none',
                    borderRadius: 6,
                    padding: '4px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: socialPreviewTab === 'og' ? '#ffffff' : 'transparent',
                    color: socialPreviewTab === 'og' ? '#05192d' : '#64748b',
                  }}
                >
                  Open Graph
                </button>
                <button
                  type="button"
                  onClick={() => setSocialPreviewTab('twitter')}
                  style={{
                    border: 'none',
                    borderRadius: 6,
                    padding: '4px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: socialPreviewTab === 'twitter' ? '#ffffff' : 'transparent',
                    color: socialPreviewTab === 'twitter' ? '#05192d' : '#64748b',
                  }}
                >
                  Twitter / X
                </button>
              </div>
            </div>

            {(() => {
              const previewImg = socialPreviewTab === 'og' ? effectiveOgImage : effectiveTwitterImage;
              const previewTitle = socialPreviewTab === 'og' ? effectiveOgTitle : effectiveTwitterTitle;
              const previewDesc = socialPreviewTab === 'og' ? effectiveOgDesc : effectiveTwitterDesc;
              return (
                <div
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 12,
                    overflow: 'hidden',
                    background: '#ffffff',
                  }}
                >
                  {previewImg ? (
                    <img
                      src={previewImg}
                      alt={previewTitle}
                      style={{ width: '100%', height: 170, objectFit: 'cover', display: 'block', background: '#f8fafc' }}
                    />
                  ) : (
                    <div
                      style={{
                        height: 150,
                        background: '#f1f5f9',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#64748b',
                        fontSize: 12.5,
                        gap: 6,
                      }}
                    >
                      <ImageIcon size={22} />
                      <span>No social image set</span>
                    </div>
                  )}

                  <div style={{ padding: '12px 14px', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748b', marginBottom: 4 }}>
                      learndepthacademy.com
                    </div>
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                      {previewTitle}
                    </div>
                    <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.45 }}>
                      {previewDesc.slice(0, 140)}
                      {previewDesc.length > 140 ? '...' : ''}
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>

          {/* SEO Validation Checklist */}
          <section className="admin-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15.5, color: '#05192d' }}>SEO Validation</h3>
              <span style={{ fontSize: 12, fontWeight: 600, color: errorCount > 0 ? '#dc2626' : warningCount > 0 ? '#b45309' : '#046848' }}>
                {errorCount} errors · {warningCount} warnings
              </span>
            </div>

            {validations.length === 0 ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 12,
                  borderRadius: 10,
                  background: '#ecfdf5',
                  color: '#065f46',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={17} />
                <span>All SEO checks pass! Ready for search engines and social sharing.</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {validations.map((item, idx) => {
                  const isErr = item.level === 'error';
                  const isWarn = item.level === 'warning';
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        gap: 10,
                        alignItems: 'flex-start',
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: isErr ? '#fef2f2' : isWarn ? '#fffbeb' : '#f8fafc',
                        border: `1px solid ${isErr ? '#fecaca' : isWarn ? '#fde68a' : '#e2e8f0'}`,
                      }}
                    >
                      {isErr ? (
                        <XCircle size={16} color="#dc2626" style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : isWarn ? (
                        <AlertTriangle size={16} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : (
                        <ExternalLink size={16} color="#475569" style={{ flexShrink: 0, marginTop: 2 }} />
                      )}
                      <div style={{ fontSize: 12.5, lineHeight: 1.45 }}>
                        <strong style={{ display: 'block', color: isErr ? '#991b1b' : isWarn ? '#92400e' : '#1e293b' }}>
                          {item.title}
                        </strong>
                        <span style={{ color: '#475569' }}>{item.detail}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
