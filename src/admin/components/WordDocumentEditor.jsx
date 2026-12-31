import { useRef, useState } from 'react';
import { Editor } from '@tinymce/tinymce-react';
import { Code2, FolderOpen, X } from 'lucide-react';

import { lessonContentService } from '../../services/lessonContentService';
import { courseResourceLibraryService } from '../../services/courseResourceLibraryService';
import ResourceLibrarySelectorModal from './ResourceLibrarySelectorModal';

const DOCUMENT_CONTENT_STYLE = `
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 16px;
    line-height: 1.75;
    color: #1e293b;
    background-color: #ffffff;
    max-width: 820px;
    margin: 24px auto;
    padding: 0 28px;
  }
  h1 { font-size: 2rem; font-weight: 800; color: #05192d; margin: 1.4em 0 0.6em; line-height: 1.25; }
  h2 { font-size: 1.5rem; font-weight: 700; color: #05192d; margin: 1.3em 0 0.5em; line-height: 1.3; }
  h3 { font-size: 1.22rem; font-weight: 700; color: #0f172a; margin: 1.15em 0 0.45em; }
  h4 { font-size: 1.05rem; font-weight: 700; color: #334155; margin: 1em 0 0.4em; }
  p { margin: 0 0 1em; }
  ul, ol { margin: 0 0 1em; padding-left: 1.5em; }
  li { margin-bottom: 0.35em; }
  blockquote {
    border-left: 4px solid #046848;
    background: #f8fafc;
    margin: 1.2em 0;
    padding: 12px 18px;
    border-radius: 0 8px 8px 0;
    color: #334155;
  }
  table { border-collapse: collapse; width: 100%; margin: 1.2em 0; }
  table td, table th { border: 1px solid #cbd5e1; padding: 8px 12px; }
  table th { background: #f1f5f9; font-weight: 700; text-align: left; }
  pre[class*="language-"], pre {
    background: #0f172a;
    color: #e2e8f0;
    padding: 14px 16px;
    border-radius: 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13.5px;
    overflow-x: auto;
  }
  code {
    background: #f1f5f9;
    color: #046848;
    padding: 2px 5px;
    border-radius: 4px;
    font-size: 0.9em;
  }
  pre code { background: transparent; color: inherit; padding: 0; }
  img { max-width: 100%; height: auto; border-radius: 8px; }
  a { color: #046848; text-decoration: underline; }
  hr { border: none; border-top: 1px solid #e2e8f0; margin: 1.8em 0; }
`;

export default function WordDocumentEditor({ lessonId, value = '', onChange, placeholder }) {
  const editorRef = useRef(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [codeLang, setCodeLang] = useState('python');
  const [codeText, setCodeText] = useState('');

  const handleInsertCode = (e) => {
    e.preventDefault();
    const editor = editorRef.current;
    if (!editor || !codeText.trim()) return;
    const escaped = codeText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    editor.insertContent(
      `<pre class="language-${codeLang}"><code>${escaped}</code></pre><p><br /></p>`
    );
    setCodeText('');
    setCodeModalOpen(false);
  };

  const handleInsertFromLibrary = async (asset) => {
    setLibraryOpen(false);
    const editor = editorRef.current;
    if (!editor || !asset) return;

    let url = asset.external_url || '';
    if (!url && asset.storage_path) {
      const { url: signed } = await courseResourceLibraryService.getAssetDownloadUrl(asset.storage_path);
      url = signed || '';
    }

    if (!url) return;

    const isImage =
      asset.resource_type === 'image' || /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url);

    if (isImage) {
      editor.insertContent(
        `<figure><img src="${url}" alt="${asset.title || 'Lesson image'}" />${
          asset.title ? `<figcaption>${asset.title}</figcaption>` : ''
        }</figure>`
      );
    } else {
      editor.insertContent(
        `<p><a href="${url}" target="_blank" rel="noopener noreferrer">${asset.title || 'Download Resource'}</a></p>`
      );
    }
  };

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: 12,
        overflow: 'hidden',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
      }}
    >
      {/* Compact Document Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          background: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
          Lesson Document Editor (Word-style Rich Text)
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            style={{ padding: '5px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => setCodeModalOpen(true)}
          >
            <Code2 size={13} /> Insert Code Snippet
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            style={{ padding: '5px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => setLibraryOpen(true)}
          >
            <FolderOpen size={13} /> Insert Media / Resource from Library
          </button>
        </div>
      </div>

      <Editor
        tinymceScriptSrc="/tinymce/tinymce.min.js"
        licenseKey="gpl"
        onInit={(_evt, editor) => {
          editorRef.current = editor;
        }}
        value={value}
        onEditorChange={(nextHtml) => {
          onChange?.(nextHtml);
        }}
        init={{
          min_height: 560,
          menubar: 'file edit view insert format tools table',
          plugins: [
            'advlist',
            'autolink',
            'lists',
            'link',
            'image',
            'charmap',
            'preview',
            'anchor',
            'searchreplace',
            'visualblocks',
            'code',
            'fullscreen',
            'insertdatetime',
            'media',
            'table',
            'wordcount',
            'codesample',
          ],
          toolbar:
            'undo redo | blocks fontfamily fontsize | bold italic underline strikethrough superscript subscript | forecolor backcolor removeformat | alignleft aligncenter alignright alignjustify | lineheight | bullist numlist outdent indent | insertcodebtn table image media link charmap hr | searchreplace fullscreen code wordcount',
          setup: (editor) => {
            editor.ui.registry.addButton('insertcodebtn', {
              icon: 'code-sample',
              text: 'Code',
              tooltip: 'Insert Code Snippet (with student Copy button)',
              onAction: () => setCodeModalOpen(true),
            });
          },
          toolbar_mode: 'sliding',
          font_family_formats:
            'Inter=Inter,sans-serif; Georgia=Georgia,serif; Arial=Arial,Helvetica,sans-serif; Times New Roman=Times New Roman,Times,serif; Monospace=ui-monospace,SFMono-Regular,Menlo,monospace',
          font_size_formats: '12px 14px 16px 18px 20px 24px 28px 32px',
          line_height_formats: '1.2 1.4 1.6 1.75 2.0',
          codesample_languages: [
            { text: 'Python', value: 'python' },
            { text: 'JavaScript', value: 'javascript' },
            { text: 'TypeScript', value: 'typescript' },
            { text: 'HTML/XML', value: 'markup' },
            { text: 'CSS', value: 'css' },
            { text: 'SQL', value: 'sql' },
            { text: 'Java', value: 'java' },
            { text: 'Bash/Shell', value: 'bash' },
            { text: 'JSON', value: 'json' },
          ],
          image_caption: true,
          image_advtab: true,
          automatic_uploads: true,
          paste_data_images: false,
          placeholder: placeholder || 'Start writing your lesson document here...',
          content_style: DOCUMENT_CONTENT_STYLE,
          images_upload_handler: async (blobInfo) => {
            const file = new File([blobInfo.blob()], blobInfo.filename() || `image-${Date.now()}.png`, {
              type: blobInfo.blob().type || 'image/png',
            });
            const up = await lessonContentService.uploadPrivateAsset(lessonId, file, 'image');
            if (up.error || !up.storagePath) {
              throw new Error(up.error?.message || 'Image upload failed');
            }
            const { url, error: urlErr } = await lessonContentService.getSignedAssetUrl(up.storagePath);
            if (urlErr || !url) {
              throw new Error(urlErr?.message || 'Could not resolve uploaded image URL');
            }
            return url;
          },
        }}
      />

      {libraryOpen && (
        <ResourceLibrarySelectorModal
          onClose={() => setLibraryOpen(false)}
          onSelect={handleInsertFromLibrary}
        />
      )}

      {codeModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1300,
            padding: 16,
          }}
        >
          <form
            onSubmit={handleInsertCode}
            className="admin-card"
            style={{ maxWidth: 620, width: '100%', padding: 20 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: 16, color: '#05192d', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Code2 size={17} color="#046848" /> Insert Code Snippet
              </strong>
              <button
                type="button"
                onClick={() => setCodeModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#64748b' }}>
              Students will see syntax-formatted code with a one-click <strong>Copy</strong> button.
            </p>
            <label className="admin-label">Language</label>
            <select
              className="admin-input"
              style={{ marginBottom: 12 }}
              value={codeLang}
              onChange={(e) => setCodeLang(e.target.value)}
            >
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="typescript">TypeScript</option>
              <option value="markup">HTML / XML</option>
              <option value="css">CSS</option>
              <option value="sql">SQL</option>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
              <option value="bash">Bash / Shell</option>
              <option value="json">JSON</option>
            </select>

            <label className="admin-label">Code</label>
            <textarea
              className="admin-input"
              rows={10}
              required
              placeholder="Paste or type your code here..."
              style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 13 }}
              value={codeText}
              onChange={(e) => setCodeText(e.target.value)}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setCodeModalOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="admin-btn admin-btn-primary">
                Insert into Lesson
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
