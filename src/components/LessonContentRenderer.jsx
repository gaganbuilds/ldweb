import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Info,
  Lightbulb,
  ListChecks,
  Quote,
  Sparkles,
} from 'lucide-react';
import {
  isValidHttpUrl,
  lessonContentService,
  parseRichContent,
  sanitizeLessonHtml,
} from '../services/lessonContentService';
import VideoPlayer from '../student/components/VideoPlayer';

function SignedPrivateImage({ storagePath, fallbackUrl, alt, caption, align = 'center' }) {
  const [src, setSrc] = useState(fallbackUrl || '');

  useEffect(() => {
    let active = true;
    if (storagePath) {
      lessonContentService.getSignedAssetUrl(storagePath).then(({ url }) => {
        if (active && url) setSrc(url);
      });
    }
    return () => {
      active = false;
    };
  }, [storagePath]);

  if (!src) return null;

  return (
    <figure
      style={{
        margin: '16px 0',
        textAlign: align,
      }}
    >
      <img
        src={src}
        alt={alt || caption || 'Lesson illustration'}
        style={{
          maxWidth: '100%',
          maxHeight: 440,
          borderRadius: 10,
          border: '1px solid #e2e8f0',
        }}
      />
      {caption && (
        <figcaption style={{ fontSize: 12.5, color: '#64748b', marginTop: 6 }}>
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function CopyableCodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      style={{
        borderRadius: 10,
        overflow: 'hidden',
        border: '1px solid #1e293b',
        background: '#0f172a',
        margin: '12px 0',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '6px 12px',
          background: '#1e293b',
          color: '#cbd5e1',
          fontSize: 11.5,
          fontWeight: 600,
        }}
      >
        <span style={{ textTransform: 'uppercase' }}>{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            background: 'none',
            border: 'none',
            color: copied ? '#86efac' : '#cbd5e1',
            cursor: 'pointer',
            fontSize: 11.5,
          }}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre
        style={{
          margin: 0,
          padding: '12px 14px',
          color: '#e2e8f0',
          fontSize: 13,
          overflowX: 'auto',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          lineHeight: 1.55,
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderTiptapText(node, key) {
  let content = node.text || '';
  const marks = node.marks || [];
  let el = <span key={key}>{content}</span>;

  for (const mark of marks) {
    if (mark.type === 'bold') el = <strong key={key}>{el}</strong>;
    else if (mark.type === 'italic') el = <em key={key}>{el}</em>;
    else if (mark.type === 'underline') el = <u key={key}>{el}</u>;
    else if (mark.type === 'strike') el = <s key={key}>{el}</s>;
    else if (mark.type === 'code') {
      el = (
        <code
          key={key}
          style={{
            background: '#f1f5f9',
            padding: '2px 5px',
            borderRadius: 4,
            fontSize: '0.9em',
            color: '#0f172a',
          }}
        >
          {el}
        </code>
      );
    } else if (mark.type === 'link' && isValidHttpUrl(mark.attrs?.href)) {
      el = (
        <a
          key={key}
          href={mark.attrs.href}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#046848', textDecoration: 'underline' }}
        >
          {el}
        </a>
      );
    }
  }
  return el;
}

function TiptapNode({ node, idx }) {
  if (!node) return null;
  if (node.type === 'text') return renderTiptapText(node, idx);
  if (node.type === 'hardBreak') return <br key={idx} />;

  const children = (node.content || []).map((child, i) => (
    <TiptapNode key={i} node={child} idx={i} />
  ));

  switch (node.type) {
    case 'doc':
      return <div>{children}</div>;
    case 'paragraph':
      return (
        <p key={idx} style={{ margin: '0 0 12px', lineHeight: 1.65, color: '#1e293b' }}>
          {children}
        </p>
      );
    case 'heading': {
      const level = node.attrs?.level || 2;
      const Tag = level === 1 ? 'h1' : level === 3 ? 'h3' : 'h2';
      return (
        <Tag key={idx} style={{ margin: '18px 0 8px', color: '#05192d', lineHeight: 1.3 }}>
          {children}
        </Tag>
      );
    }
    case 'bulletList':
      return (
        <ul key={idx} style={{ margin: '0 0 12px', paddingLeft: 22, lineHeight: 1.6 }}>
          {children}
        </ul>
      );
    case 'orderedList':
      return (
        <ol key={idx} style={{ margin: '0 0 12px', paddingLeft: 22, lineHeight: 1.6 }}>
          {children}
        </ol>
      );
    case 'listItem':
      return (
        <li key={idx} style={{ marginBottom: 4 }}>
          {children}
        </li>
      );
    case 'blockquote':
      return (
        <blockquote
          key={idx}
          style={{
            margin: '12px 0',
            padding: '8px 14px',
            borderLeft: '3px solid #046848',
            background: '#f8faf9',
            color: '#334155',
          }}
        >
          {children}
        </blockquote>
      );
    case 'horizontalRule':
      return <hr key={idx} style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '16px 0' }} />;
    case 'codeBlock': {
      const text = (node.content || []).map((c) => c.text || '').join('');
      return (
        <CopyableCodeBlock
          key={idx}
          code={text}
          language={node.attrs?.language || 'code'}
        />
      );
    }
    case 'image':
      if (!isValidHttpUrl(node.attrs?.src)) return null;
      return (
        <img
          key={idx}
          src={node.attrs.src}
          alt={node.attrs?.alt || 'Lesson image'}
          style={{ maxWidth: '100%', borderRadius: 8, margin: '10px 0' }}
        />
      );
    case 'table':
      return (
        <div key={idx} style={{ overflowX: 'auto', margin: '12px 0' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <tbody>{children}</tbody>
          </table>
        </div>
      );
    case 'tableRow':
      return <tr key={idx}>{children}</tr>;
    case 'tableHeader':
      return (
        <th
          key={idx}
          style={{
            border: '1px solid #cbd5e1',
            padding: '8px 10px',
            background: '#f1f5f9',
            textAlign: 'left',
          }}
        >
          {children}
        </th>
      );
    case 'tableCell':
      return (
        <td key={idx} style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}>
          {children}
        </td>
      );
    default:
      return <div key={idx}>{children}</div>;
  }
}

function CalloutBox({ tone = 'note', title, items, body }) {
  const styles = {
    learning_objectives: { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', icon: ListChecks },
    key_takeaways: { bg: '#f0fdf4', border: '#bbf7d0', color: '#166534', icon: Sparkles },
    note: { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af', icon: Info },
    tip: { bg: '#ecfdf5', border: '#a7f3d0', color: '#046848', icon: Lightbulb },
    warning: { bg: '#fef2f2', border: '#fecaca', color: '#991b1b', icon: AlertTriangle },
    summary: { bg: '#f8fafc', border: '#cbd5e1', color: '#0f172a', icon: CheckCircle2 },
  }[tone] || { bg: '#f8fafc', border: '#cbd5e1', color: '#0f172a', icon: Info };

  const Icon = styles.icon;

  return (
    <div
      style={{
        background: styles.bg,
        border: `1px solid ${styles.border}`,
        borderRadius: 10,
        padding: '14px 16px',
        margin: '14px 0',
        color: styles.color,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
        <Icon size={16} />
        <span>{title}</span>
      </div>
      {Array.isArray(items) && items.length > 0 ? (
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13.5, lineHeight: 1.6 }}>
          {items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
      ) : (
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6 }}>{body}</p>
      )}
    </div>
  );
}

export default function LessonContentRenderer({
  lesson,
  resources = [],
  isPreview = false,
  videoProps = {},
  onExternalResourceOpened,
}) {
  const [signedFileUrl, setSignedFileUrl] = useState('');
  const [showTranscript, setShowTranscript] = useState(false);

  const primaryResource = resources[0] || null;

  useEffect(() => {
    let active = true;
    if (
      (lesson?.lesson_type === 'pdf' || lesson?.lesson_type === 'presentation') &&
      primaryResource?.storage_path
    ) {
      lessonContentService.getSignedAssetUrl(primaryResource.storage_path).then(({ url }) => {
        if (active && url) setSignedFileUrl(url);
      });
    } else {
      setSignedFileUrl('');
    }
    return () => {
      active = false;
    };
  }, [lesson?.lesson_type, primaryResource?.storage_path]);

  if (!lesson) return null;

  const parsedRich = parseRichContent(lesson.rich_content);
  const chapters = Array.isArray(lesson.video_chapters) ? lesson.video_chapters : [];
  const contentMeta = lesson.content_meta || {};
  const allowDownload = contentMeta.allow_download !== false;
  const isPdfFile =
    lesson.lesson_type === 'pdf' ||
    String(primaryResource?.title || '').toLowerCase().endsWith('.pdf');

  return (
    <div>
      {isPreview && (
        <div
          style={{
            padding: '8px 14px',
            borderRadius: 8,
            background: '#fef3c7',
            border: '1px solid #fde68a',
            color: '#92400e',
            fontSize: 12.5,
            fontWeight: 600,
            marginBottom: 14,
          }}
        >
          Administrator Preview Mode — Progress, bookmarks, and notes are not recorded.
        </div>
      )}

      {/* Video Renderer */}
      {lesson.lesson_type === 'video' && (
        <div style={{ marginBottom: 20 }}>
          <VideoPlayer
            videoUrl={lesson.video_url}
            title={lesson.video_title || lesson.title}
            {...videoProps}
          />

          {chapters.length > 0 && (
            <div className="ld-card" style={{ marginTop: 14, padding: 14 }}>
              <strong style={{ display: 'block', fontSize: 13.5, marginBottom: 8 }}>
                Video Chapters
              </strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {chapters.map((ch, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      gap: 10,
                      alignItems: 'baseline',
                      fontSize: 13,
                      padding: '4px 0',
                      borderBottom: idx < chapters.length - 1 ? '1px solid #f1f5f9' : 'none',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        color: '#046848',
                        minWidth: 52,
                      }}
                    >
                      {ch.timestamp}
                    </span>
                    <div>
                      <strong>{ch.title}</strong>
                      {ch.description && (
                        <span style={{ color: '#64748b', marginLeft: 6 }}>{ch.description}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {lesson.transcript_text && (
            <div className="ld-card" style={{ marginTop: 12, padding: 14 }}>
              <button
                type="button"
                onClick={() => setShowTranscript((v) => !v)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontWeight: 700,
                  fontSize: 13.5,
                  color: '#046848',
                  cursor: 'pointer',
                }}
              >
                {showTranscript ? 'Hide Transcript' : 'Show Video Transcript'}
              </button>
              {showTranscript && (
                <p
                  style={{
                    margin: '10px 0 0',
                    fontSize: 13,
                    color: '#334155',
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.6,
                  }}
                >
                  {lesson.transcript_text}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* PDF & Presentation Signed Viewer */}
      {(lesson.lesson_type === 'pdf' || lesson.lesson_type === 'presentation') && (
        <div className="ld-card" style={{ marginBottom: 20 }}>
          {primaryResource ? (
            <>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: isPdfFile && signedFileUrl ? 12 : 0,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileText size={18} color="#046848" />
                  <div>
                    <strong style={{ display: 'block', fontSize: 14 }}>
                      {primaryResource.title}
                    </strong>
                    {primaryResource.file_size_bytes ? (
                      <small style={{ color: '#64748b' }}>
                        {(primaryResource.file_size_bytes / 1024 / 1024).toFixed(2)} MB
                      </small>
                    ) : null}
                  </div>
                </div>
                {allowDownload && signedFileUrl && (
                  <a
                    href={signedFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ld-secondary-btn"
                  >
                    <Download size={14} /> Download File
                  </a>
                )}
              </div>

              {isPdfFile && signedFileUrl ? (
                <iframe
                  title={primaryResource.title || lesson.title}
                  src={signedFileUrl}
                  style={{
                    width: '100%',
                    height: 500,
                    border: '1px solid #e2e8f0',
                    borderRadius: 8,
                  }}
                />
              ) : !isPdfFile ? (
                <p style={{ margin: '10px 0 0', fontSize: 13, color: '#64748b' }}>
                  PowerPoint (.ppt / .pptx) files cannot be previewed directly in-browser. Use the
                  Download button above to open the presentation.
                </p>
              ) : null}
            </>
          ) : lesson.external_url && isValidHttpUrl(lesson.external_url) ? (
            <a
              href={lesson.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="ld-primary-btn"
              style={{ width: 'auto', textDecoration: 'none' }}
            >
              Open Document <ExternalLink size={14} />
            </a>
          ) : (
            <div style={{ fontSize: 13.5, color: '#64748b' }}>
              No document has been attached to this lesson yet.
            </div>
          )}
        </div>
      )}

      {/* External Resource Card */}
      {lesson.lesson_type === 'external_resource' && (
        <div className="ld-card" style={{ marginBottom: 20 }}>
          {lesson.external_url && isValidHttpUrl(lesson.external_url) ? (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#046848', textTransform: 'uppercase', marginBottom: 4 }}>
                {contentMeta.resource_category || 'External Resource'}
                {contentMeta.reading_time ? ` · ${contentMeta.reading_time}` : ''}
              </div>
              <h4 style={{ margin: '0 0 6px', fontSize: 16 }}>
                {contentMeta.resource_title || lesson.title}
              </h4>
              {contentMeta.resource_description && (
                <p style={{ margin: '0 0 12px', fontSize: 13.5, color: '#475569' }}>
                  {contentMeta.resource_description}
                </p>
              )}
              <a
                href={lesson.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="ld-primary-btn"
                style={{ width: 'auto', textDecoration: 'none' }}
                onClick={() => onExternalResourceOpened?.(lesson)}
              >
                Open External Resource <ExternalLink size={14} />
              </a>
            </div>
          ) : (
            <div style={{ fontSize: 13.5, color: '#64748b' }}>
              No external URL configured yet.
            </div>
          )}
        </div>
      )}

      {/* Structured Blocks or Legacy Markdown Content */}
      {parsedRich.mode === 'blocks' && parsedRich.blocks.length > 0 && (
        <div className="ld-card" style={{ marginBottom: 20 }}>
          {parsedRich.blocks.map((block, idx) => {
            if (block.type === 'rich_text') {
              return block.json ? (
                <TiptapNode key={block.id || idx} node={block.json} idx={idx} />
              ) : (
                <ReactMarkdown key={block.id || idx} remarkPlugins={[remarkGfm]}>
                  {block.text || ''}
                </ReactMarkdown>
              );
            }
            if (block.type === 'image') {
              return (
                <SignedPrivateImage
                  key={block.id || idx}
                  storagePath={block.storage_path}
                  fallbackUrl={block.url}
                  alt={block.alt}
                  caption={block.caption}
                  align={block.align || 'center'}
                />
              );
            }
            if (block.type === 'code_example') {
              return (
                <CopyableCodeBlock
                  key={block.id || idx}
                  code={block.code || ''}
                  language={block.language || 'python'}
                />
              );
            }
            if (block.type === 'quote') {
              return (
                <blockquote
                  key={block.id || idx}
                  style={{
                    margin: '14px 0',
                    padding: '12px 16px',
                    borderLeft: '4px solid #046848',
                    background: '#f8faf9',
                    borderRadius: '0 8px 8px 0',
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <Quote size={16} color="#046848" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <p style={{ margin: 0, fontStyle: 'italic', color: '#1e293b' }}>
                        {block.text}
                      </p>
                      {block.author && (
                        <footer style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                          — {block.author}
                        </footer>
                      )}
                    </div>
                  </div>
                </blockquote>
              );
            }
            if (
              ['note', 'tip', 'warning', 'learning_objectives', 'key_takeaways', 'summary'].includes(
                block.type
              )
            ) {
              const defaultTitles = {
                learning_objectives: 'Learning Objectives',
                key_takeaways: 'Key Takeaways',
                note: 'Important Note',
                tip: 'Pro Tip',
                warning: 'Warning',
                summary: 'Lesson Summary',
              };
              return (
                <CalloutBox
                  key={block.id || idx}
                  tone={block.type}
                  title={block.title || defaultTitles[block.type]}
                  items={block.items}
                  body={block.text}
                />
              );
            }
            if (block.type === 'video_embed' && isValidHttpUrl(block.url)) {
              return (
                <div key={block.id || idx} style={{ margin: '14px 0' }}>
                  <VideoPlayer videoUrl={block.url} title={block.title || 'Embedded Video'} />
                </div>
              );
            }
            if (block.type === 'table' && Array.isArray(block.rows)) {
              return (
                <div key={block.id || idx} style={{ overflowX: 'auto', margin: '14px 0' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                    <tbody>
                      {block.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) =>
                            rIdx === 0 ? (
                              <th
                                key={cIdx}
                                style={{
                                  border: '1px solid #cbd5e1',
                                  padding: '8px 10px',
                                  background: '#f1f5f9',
                                  textAlign: 'left',
                                }}
                              >
                                {cell}
                              </th>
                            ) : (
                              <td
                                key={cIdx}
                                style={{ border: '1px solid #cbd5e1', padding: '8px 10px' }}
                              >
                                {cell}
                              </td>
                            )
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
            if (block.type === 'downloadable_resource') {
              return (
                <div
                  key={block.id || idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    margin: '10px 0',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <BookOpen size={16} color="#046848" />
                    <span style={{ fontSize: 13.5, fontWeight: 600 }}>
                      {block.title || 'Attached Resource'}
                    </span>
                  </div>
                  {isValidHttpUrl(block.url) && (
                    <a
                      href={block.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ld-secondary-btn"
                    >
                      Open
                    </a>
                  )}
                </div>
              );
            }
            return null;
          })}
        </div>
      )}

      {parsedRich.mode === 'html' && parsedRich.html && (
        <SanitizedDocumentView html={parsedRich.html} />
      )}

      {parsedRich.mode === 'markdown' && lesson.rich_content && (
        <div className="ld-card lms-markdown" style={{ marginBottom: 20 }}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{lesson.rich_content}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}

function SanitizedDocumentView({ html }) {
  const containerRef = useRef(null);
  const safeHtml = sanitizeLessonHtml(html);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const pres = root.querySelectorAll('pre');
    pres.forEach((pre) => {
      if (pre.dataset.copyAttached === '1') return;
      pre.dataset.copyAttached = '1';
      pre.style.position = 'relative';
      pre.style.paddingTop = '38px';

      const langMatch = (pre.className || '').match(/language-([a-z0-9_-]+)/i);
      const langLabel = langMatch ? langMatch[1].toUpperCase() : 'CODE';

      const header = document.createElement('div');
      header.style.cssText =
        'position:absolute;top:0;left:0;right:0;height:30px;padding:0 12px;display:flex;align-items:center;justify-content:space-between;background:#1e293b;border-bottom:1px solid #334155;font-size:11px;font-weight:700;color:#cbd5e1;border-radius:10px 10px 0 0;';

      const langSpan = document.createElement('span');
      langSpan.textContent = langLabel;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Copy Code';
      btn.style.cssText =
        'padding:2px 9px;font-size:11px;font-weight:600;border-radius:5px;border:1px solid rgba(255,255,255,0.22);background:#0f172a;color:#e2e8f0;cursor:pointer;';
      btn.onclick = () => {
        const code = pre.querySelector('code')?.innerText || pre.innerText || '';
        navigator.clipboard?.writeText(code);
        btn.textContent = 'Copied!';
        btn.style.color = '#86efac';
        setTimeout(() => {
          btn.textContent = 'Copy Code';
          btn.style.color = '#e2e8f0';
        }, 1500);
      };

      header.appendChild(langSpan);
      header.appendChild(btn);
      pre.appendChild(header);
    });
  }, [safeHtml]);

  if (!safeHtml) return null;

  return (
    <div className="ld-doc-content" style={{ marginBottom: 20 }}>
      <style>{`
        .ld-doc-content { font-size: inherit; line-height: 1.75; color: #101b34; }
        .ld-doc-content h1 { font-size: 1.75em; font-weight: 800; color: #101b34; margin: 1.15em 0 0.55em; line-height: 1.25; }
        .ld-doc-content h2 { font-size: 1.38em; font-weight: 700; color: #101b34; margin: 1.1em 0 0.5em; line-height: 1.3; }
        .ld-doc-content h3 { font-size: 1.15em; font-weight: 700; color: #101b34; margin: 0.95em 0 0.45em; }
        .ld-doc-content h4 { font-size: 1.02em; font-weight: 700; color: #334155; margin: 0.85em 0 0.35em; }
        .ld-doc-content p { margin: 0 0 1em; }
        .ld-doc-content ul, .ld-doc-content ol { margin: 0 0 1em; padding-left: 1.5em; }
        .ld-doc-content li { margin-bottom: 0.35em; }
        .ld-doc-content blockquote { border-left: 4px solid #2463d8; background: #eaf1ff; margin: 1.2em 0; padding: 12px 18px; border-radius: 0 10px 10px 0; color: #101b34; }
        .ld-doc-content table { width: 100%; border-collapse: collapse; margin: 1.2em 0; display: block; overflow-x: auto; }
        .ld-doc-content th, .ld-doc-content td { border: 1px solid #dce3ed; padding: 8px 12px; text-align: left; }
        .ld-doc-content th { background: #f2f5fb; font-weight: 700; }
        .ld-doc-content pre { background: #172335; color: #e2e8f0; padding: 14px 16px; border-radius: 10px; overflow-x: auto; font-size: 13.5px; line-height: 1.55; margin: 1.1em 0; }
        .ld-doc-content code { background: #f2f5fb; color: #102b65; padding: 2px 5px; border-radius: 4px; font-size: 0.9em; }
        .ld-doc-content pre code { background: transparent; color: inherit; padding: 0; }
        .ld-doc-content img { max-width: 100%; height: auto; border-radius: 10px; }
        .ld-doc-content figure { margin: 1.2em 0; }
        .ld-doc-content figcaption { font-size: 12.5px; color: #64728a; margin-top: 6px; }
        .ld-doc-content a { color: #2463d8; text-decoration: underline; }
        .ld-doc-content hr { border: none; border-top: 1px solid #dce3ed; margin: 1.6em 0; }
      `}</style>
      <div ref={containerRef} dangerouslySetInnerHTML={{ __html: safeHtml }} />
    </div>
  );
}
