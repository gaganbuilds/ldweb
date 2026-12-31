import { useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Code,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Plus,
  Quote,
  Redo2,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { lessonContentService } from '../../services/lessonContentService';

export const BLOCK_CATALOG = [
  { type: 'rich_text', label: 'Rich Text' },
  { type: 'learning_objectives', label: 'Learning Objectives' },
  { type: 'key_takeaways', label: 'Key Takeaways' },
  { type: 'code_example', label: 'Code Example' },
  { type: 'image', label: 'Image' },
  { type: 'note', label: 'Important Note' },
  { type: 'tip', label: 'Tip' },
  { type: 'warning', label: 'Warning' },
  { type: 'quote', label: 'Quote' },
  { type: 'table', label: 'Table' },
  { type: 'video_embed', label: 'Video Embed' },
  { type: 'summary', label: 'Summary' },
];

function TiptapEditorInstance({ initialJson, initialText, onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      LinkExtension.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: 'Write clear, structured lesson content...' }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: initialJson || (initialText ? `<p>${initialText}</p>` : '<p></p>'),
    onUpdate: ({ editor: ed }) => {
      onChange({ json: ed.getJSON(), text: ed.getText() });
    },
  });

  if (!editor) return null;

  const btnStyle = (active) => ({
    padding: '5px 7px',
    borderRadius: 6,
    border: '1px solid #e2e8f0',
    background: active ? '#05192d' : '#ffffff',
    color: active ? '#ffffff' : '#334155',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
  });

  const handleSetLink = () => {
    const url = window.prompt('Enter URL (https://...)');
    if (!url) return;
    editor.chain().focus().setLink({ href: url }).run();
  };

  return (
    <div style={{ border: '1px solid #cbd5e1', borderRadius: 10, overflow: 'hidden', background: '#fff' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 4,
          padding: '8px 10px',
          background: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <button
          type="button"
          style={btnStyle(editor.isActive('heading', { level: 1 }))}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          title="Heading 1"
        >
          <Heading1 size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(editor.isActive('heading', { level: 2 }))}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          title="Heading 2"
        >
          <Heading2 size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(editor.isActive('heading', { level: 3 }))}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          title="Heading 3"
        >
          <Heading3 size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(editor.isActive('bold'))}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
        >
          <Bold size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(editor.isActive('italic'))}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic"
        >
          <Italic size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(editor.isActive('strike'))}
          onClick={() => editor.chain().focus().toggleStrike().run()}
          title="Strikethrough"
        >
          <Strikethrough size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(editor.isActive('bulletList'))}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="Bullet List"
        >
          <List size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(editor.isActive('orderedList'))}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title="Numbered List"
        >
          <ListOrdered size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(editor.isActive('blockquote'))}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          title="Blockquote"
        >
          <Quote size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(editor.isActive('code'))}
          onClick={() => editor.chain().focus().toggleCode().run()}
          title="Inline Code"
        >
          <Code size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(editor.isActive('codeBlock'))}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          title="Code Block"
        >
          <Code2 size={14} />
        </button>
        <button type="button" style={btnStyle(false)} onClick={handleSetLink} title="Insert Link">
          <LinkIcon size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(false)}
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
          title="Insert Table"
        >
          <TableIcon size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(false)}
          onClick={() => editor.chain().focus().undo().run()}
          title="Undo"
        >
          <Undo2 size={14} />
        </button>
        <button
          type="button"
          style={btnStyle(false)}
          onClick={() => editor.chain().focus().redo().run()}
          title="Redo"
        >
          <Redo2 size={14} />
        </button>
      </div>
      <div style={{ padding: '12px 14px', minHeight: 150 }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

export default function RichTextBlockEditor({ lessonId, blocks, onChange }) {
  const safeBlocks = Array.isArray(blocks) ? blocks : [];
  const [uploadingId, setUploadingId] = useState(null);
  const [uploadError, setUploadError] = useState('');

  const addBlock = (type) => {
    const id = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let nextBlock = { id, type };
    if (type === 'rich_text') nextBlock = { ...nextBlock, json: null, text: '' };
    else if (type === 'code_example') nextBlock = { ...nextBlock, language: 'python', code: '' };
    else if (type === 'image') nextBlock = { ...nextBlock, storage_path: '', alt: '', caption: '', align: 'center' };
    else if (type === 'quote') nextBlock = { ...nextBlock, text: '', author: '' };
    else if (type === 'learning_objectives' || type === 'key_takeaways') {
      nextBlock = { ...nextBlock, title: '', items: [''] };
    } else if (type === 'table') {
      nextBlock = {
        ...nextBlock,
        rows: [
          ['Column 1', 'Column 2'],
          ['Value 1', 'Value 2'],
        ],
      };
    } else if (type === 'video_embed') {
      nextBlock = { ...nextBlock, title: '', url: '' };
    } else {
      nextBlock = { ...nextBlock, title: '', text: '' };
    }
    onChange([...safeBlocks, nextBlock]);
  };

  const updateBlock = (id, patch) => {
    onChange(safeBlocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBlock = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= safeBlocks.length) return;
    const next = [...safeBlocks];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  const removeBlock = (id) => {
    onChange(safeBlocks.filter((b) => b.id !== id));
  };

  const handleImageUpload = async (blockId, file) => {
    if (!file) return;
    setUploadError('');
    setUploadingId(blockId);
    const up = await lessonContentService.uploadPrivateAsset(lessonId, file, 'image');
    setUploadingId(null);
    if (up.error) {
      setUploadError(up.error.message || 'Image upload failed.');
      return;
    }
    updateBlock(blockId, { storage_path: up.storagePath, alt: file.name });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {uploadError && <div className="admin-alert error">{uploadError}</div>}

      {safeBlocks.length === 0 ? (
        <div
          className="admin-card"
          style={{ padding: 30, textAlign: 'center', borderStyle: 'dashed' }}
        >
          <p style={{ margin: '0 0 12px', fontSize: 14, color: '#64748b' }}>
            Start building this lesson by adding a Rich Text block or structured educational block below.
          </p>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => addBlock('rich_text')}
          >
            <Plus size={14} /> Add Rich Text Block
          </button>
        </div>
      ) : (
        safeBlocks.map((block, idx) => (
          <div key={block.id || idx} className="admin-card" style={{ padding: 16 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
                paddingBottom: 8,
                borderBottom: '1px solid #f1f5f9',
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#046848',
                  letterSpacing: '0.05em',
                }}
              >
                {BLOCK_CATALOG.find((c) => c.type === block.type)?.label || block.type}
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className="admin-action-btn"
                  disabled={idx === 0}
                  onClick={() => moveBlock(idx, -1)}
                  title="Move block up"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  className="admin-action-btn"
                  disabled={idx === safeBlocks.length - 1}
                  onClick={() => moveBlock(idx, 1)}
                  title="Move block down"
                >
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className="admin-action-btn"
                  onClick={() => removeBlock(block.id)}
                  title="Remove block"
                  style={{ color: '#dc2626' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {block.type === 'rich_text' && (
              <TiptapEditorInstance
                initialJson={block.json}
                initialText={block.text}
                onChange={({ json, text }) => updateBlock(block.id, { json, text })}
              />
            )}

            {block.type === 'code_example' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input
                  className="admin-input"
                  value={block.language || ''}
                  onChange={(e) => updateBlock(block.id, { language: e.target.value })}
                  placeholder="Language (e.g. python, sql, javascript)"
                />
                <textarea
                  className="admin-input"
                  rows={6}
                  style={{ fontFamily: 'monospace', fontSize: 13 }}
                  value={block.code || ''}
                  onChange={(e) => updateBlock(block.id, { code: e.target.value })}
                  placeholder="Paste or write code example..."
                />
              </div>
            )}

            {block.type === 'image' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <label className="admin-btn admin-btn-secondary" style={{ cursor: 'pointer' }}>
                    {uploadingId === block.id ? (
                      <Loader2 className="spinner" size={14} />
                    ) : (
                      <Upload size={14} />
                    )}
                    <span>{block.storage_path ? 'Replace Image' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      hidden
                      onChange={(e) => handleImageUpload(block.id, e.target.files?.[0])}
                    />
                  </label>
                  {block.storage_path && (
                    <span style={{ fontSize: 12, color: '#046848', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <ImageIcon size={13} /> Stored privately
                    </span>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 120px', gap: 8 }}>
                  <input
                    className="admin-input"
                    value={block.alt || ''}
                    onChange={(e) => updateBlock(block.id, { alt: e.target.value })}
                    placeholder="Alt text"
                  />
                  <input
                    className="admin-input"
                    value={block.caption || ''}
                    onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                    placeholder="Caption (optional)"
                  />
                  <select
                    className="admin-input"
                    value={block.align || 'center'}
                    onChange={(e) => updateBlock(block.id, { align: e.target.value })}
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
              </div>
            )}

            {block.type === 'quote' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <textarea
                  className="admin-input"
                  rows={2}
                  value={block.text || ''}
                  onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                  placeholder="Quote text..."
                />
                <input
                  className="admin-input"
                  value={block.author || ''}
                  onChange={(e) => updateBlock(block.id, { author: e.target.value })}
                  placeholder="Attribution (optional)"
                />
              </div>
            )}

            {(block.type === 'learning_objectives' || block.type === 'key_takeaways') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input
                  className="admin-input"
                  value={block.title || ''}
                  onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                  placeholder="Section heading (optional)"
                />
                {(block.items || ['']).map((it, i) => (
                  <div key={i} style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="admin-input"
                      value={it}
                      onChange={(e) => {
                        const next = (block.items || ['']).map((x, xi) =>
                          xi === i ? e.target.value : x
                        );
                        updateBlock(block.id, { items: next });
                      }}
                      placeholder={`Item ${i + 1}`}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={() =>
                        updateBlock(block.id, {
                          items: (block.items || ['']).filter((_, xi) => xi !== i),
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() =>
                    updateBlock(block.id, { items: [...(block.items || []), ''] })
                  }
                >
                  <Plus size={13} /> Add Item
                </button>
              </div>
            )}

            {['note', 'tip', 'warning', 'summary'].includes(block.type) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input
                  className="admin-input"
                  value={block.title || ''}
                  onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                  placeholder="Custom title (optional)"
                />
                <textarea
                  className="admin-input"
                  rows={3}
                  value={block.text || ''}
                  onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                  placeholder="Callout content..."
                />
              </div>
            )}

            {block.type === 'video_embed' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input
                  className="admin-input"
                  value={block.title || ''}
                  onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                  placeholder="Video title"
                />
                <input
                  className="admin-input"
                  type="url"
                  value={block.url || ''}
                  onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                  placeholder="YouTube, Vimeo, or MP4 URL"
                />
              </div>
            )}

            {block.type === 'table' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(block.rows || []).map((row, rIdx) => (
                  <div key={rIdx} style={{ display: 'flex', gap: 6 }}>
                    {row.map((cell, cIdx) => (
                      <input
                        key={cIdx}
                        className="admin-input"
                        value={cell}
                        onChange={(e) => {
                          const nextRows = block.rows.map((r, ri) =>
                            ri === rIdx ? r.map((c, ci) => (ci === cIdx ? e.target.value : c)) : r
                          );
                          updateBlock(block.id, { rows: nextRows });
                        }}
                      />
                    ))}
                  </div>
                ))}
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => {
                    const cols = block.rows?.[0]?.length || 2;
                    updateBlock(block.id, {
                      rows: [...(block.rows || []), Array(cols).fill('')],
                    });
                  }}
                >
                  <Plus size={13} /> Add Row
                </button>
              </div>
            )}
          </div>
        ))
      )}

      {/* Add Block Bar */}
      <div
        className="admin-card"
        style={{
          padding: 14,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginRight: 4 }}>
          + Add Block:
        </span>
        {BLOCK_CATALOG.map((item) => (
          <button
            key={item.type}
            type="button"
            className="admin-btn admin-btn-secondary"
            style={{ padding: '5px 10px', fontSize: 12 }}
            onClick={() => addBlock(item.type)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
