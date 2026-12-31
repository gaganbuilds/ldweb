import { useEffect, useState } from 'react';
import {
  Archive,
  CheckSquare,
  FileCode,
  FileText,
  Film,
  Folder,
  FolderPlus,
  Grid,
  Headphones,
  Image as ImageIcon,
  List,
  Loader2,
  Package,
  RefreshCcw,
  Search,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  courseResourceLibraryService,
  RESOURCE_CATEGORIES,
} from '../../../services/courseResourceLibraryService';
import ResourceLibraryUploader from './ResourceLibraryUploader';
import ResourceDetailsDrawer from './ResourceDetailsDrawer';
import '../../styles/admin.css';

const CATEGORY_ICON = {
  pdf: FileText,
  document: FileText,
  presentation: FileText,
  image: ImageIcon,
  audio: Headphones,
  video: Film,
  code: FileCode,
  archive: Package,
};

const formatBytes = (bytes) => {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export default function ResourceLibrary({ embedded = false }) {
  const { user } = useAuth();

  const [resources, setResources] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState({ totalResources: 0, totalBytes: 0, recentUploads: 0 });
  const [folders, setFolders] = useState([]);

  const [category, setCategory] = useState('all');
  const [folderId, setFolderId] = useState('all');
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [visibility, setVisibility] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [uploaderOpen, setUploaderOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkFolderTarget, setBulkFolderTarget] = useState('');

  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  const triggerReload = () => setRefreshTick((t) => t + 1);

  useEffect(() => {
    let active = true;
    const run = async () => {
      const [resList, statsRes, folderRes] = await Promise.all([
        courseResourceLibraryService.getResources(
          {
            search: submittedSearch,
            category,
            folderId,
            visibility,
            tag: tagFilter,
            includeArchived,
            sortBy,
          },
          { page, pageSize: 24 }
        ),
        courseResourceLibraryService.getResourceStatistics(),
        courseResourceLibraryService.getFolders(),
      ]);
      if (!active) return;
      if (resList.error) {
        setError(
          resList.error.message?.includes('does not exist')
            ? 'Resource Library tables not created yet. Run setup_course_builder_phase4.sql in Supabase.'
            : resList.error.message || 'Could not load resources.'
        );
        setResources([]);
      } else {
        setError('');
        setResources(resList.data || []);
        setTotalCount(resList.totalCount || 0);
      }
      setStats(statsRes);
      setFolders(folderRes.data || []);
      setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [
    submittedSearch,
    category,
    folderId,
    visibility,
    tagFilter,
    includeArchived,
    sortBy,
    page,
    refreshTick,
  ]);

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    const { data, error: err } = await courseResourceLibraryService.createFolder(
      { name: newFolderName },
      user?.id
    );
    setCreatingFolder(false);
    if (err) {
      setError(err.message);
      return;
    }
    if (data) setFolders((prev) => [...prev, data]);
    setNewFolderName('');
  };

  const handleDeleteFolder = async (f) => {
    if (!window.confirm(`Delete empty folder "${f.name}"?`)) return;
    const { error: err } = await courseResourceLibraryService.deleteFolder(f.id);
    if (err) {
      setError(err.message);
      return;
    }
    setFolders((prev) => prev.filter((x) => x.id !== f.id));
    if (folderId === f.id) setFolderId('all');
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkMove = async () => {
    if (!selectedIds.length) return;
    const res = await courseResourceLibraryService.bulkMoveToFolder(
      selectedIds,
      bulkFolderTarget || null
    );
    setActionMsg(`Moved ${res.succeeded} resource(s)${res.failed ? `, ${res.failed} failed` : ''}.`);
    setSelectedIds([]);
    triggerReload();
  };

  const handleBulkArchive = async () => {
    if (!selectedIds.length) return;
    const res = await courseResourceLibraryService.bulkArchive(selectedIds);
    setActionMsg(`Archived ${res.succeeded} resource(s)${res.failed ? `, ${res.failed} failed` : ''}.`);
    setSelectedIds([]);
    triggerReload();
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (!window.confirm(`Attempt to delete ${selectedIds.length} selected resource(s)? Attached resources will be skipped.`)) {
      return;
    }
    const res = await courseResourceLibraryService.bulkDelete(selectedIds);
    setActionMsg(
      `Deleted ${res.succeeded} unused resource(s)${res.failed ? `, ${res.failed} skipped (in use)` : ''}.`
    );
    setSelectedIds([]);
    triggerReload();
  };

  return (
    <div className={embedded ? '' : 'admin-page'}>
      {/* Header */}
      <div className="admin-page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="admin-page-title" style={{ fontSize: embedded ? 20 : undefined }}>
            Resource Library
          </h1>
          <p className="admin-page-subtitle">
            Centralized educational assets — upload once, organize in folders, and reuse across lessons
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => setUploaderOpen(true)}
          >
            <Upload size={15} /> Upload Resource
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => {
              setLoading(true);
              triggerReload();
            }}
            title="Refresh"
          >
            <RefreshCcw size={15} />
          </button>
        </div>
      </div>

      {/* Real DB Statistics */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div className="admin-card" style={{ padding: '12px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Active Resources</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#05192d' }}>
            {stats.totalResources}
          </div>
        </div>
        <div className="admin-card" style={{ padding: '12px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Storage Used</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#05192d' }}>
            {formatBytes(stats.totalBytes)}
          </div>
        </div>
        <div className="admin-card" style={{ padding: '12px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Recent Uploads (7d)</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#05192d' }}>
            {stats.recentUploads}
          </div>
        </div>
      </div>

      {error && <div className="admin-alert error" style={{ marginBottom: 14 }}>{error}</div>}
      {actionMsg && (
        <div
          className="admin-alert success"
          style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between' }}
        >
          <span>{actionMsg}</span>
          <button
            type="button"
            onClick={() => setActionMsg('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Category Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
        {RESOURCE_CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => {
              setCategory(cat.key);
              setPage(1);
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: category === cat.key ? '#05192d' : '#ffffff',
              color: category === cat.key ? '#ffffff' : '#334155',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Main Split: Folders | Grid/List | Details Drawer */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: selectedResource
            ? '210px minmax(0, 1fr) 320px'
            : '210px minmax(0, 1fr)',
          gap: 14,
          alignItems: 'start',
        }}
      >
        {/* Folders Sidebar */}
        <aside className="admin-card" style={{ padding: 14 }}>
          <strong style={{ display: 'block', fontSize: 13, marginBottom: 10, color: '#05192d' }}>
            Folders
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
            {[
              { id: 'all', name: 'All Library Files' },
              { id: 'root', name: 'Root (Unfiled)' },
            ].map((base) => (
              <button
                key={base.id}
                type="button"
                onClick={() => {
                  setFolderId(base.id);
                  setPage(1);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 9px',
                  borderRadius: 7,
                  border: 'none',
                  background: folderId === base.id ? '#ecfdf5' : 'transparent',
                  color: folderId === base.id ? '#046848' : '#334155',
                  fontSize: 12.5,
                  fontWeight: folderId === base.id ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Folder size={14} />
                <span>{base.name}</span>
              </button>
            ))}

            {folders.map((f) => (
              <div
                key={f.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 4,
                  background: folderId === f.id ? '#ecfdf5' : 'transparent',
                  borderRadius: 7,
                  paddingRight: 4,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setFolderId(f.id);
                    setPage(1);
                  }}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '7px 9px',
                    borderRadius: 7,
                    border: 'none',
                    background: 'transparent',
                    color: folderId === f.id ? '#046848' : '#334155',
                    fontSize: 12.5,
                    fontWeight: folderId === f.id ? 700 : 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <Folder size={14} />
                  <span>{f.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteFolder(f)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                  title="Delete empty folder"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateFolder} style={{ display: 'flex', gap: 6 }}>
            <input
              className="admin-input"
              style={{ fontSize: 12, padding: '6px 8px' }}
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="New folder..."
            />
            <button
              type="submit"
              className="admin-btn admin-btn-secondary"
              style={{ padding: '6px 8px' }}
              disabled={creatingFolder}
              title="Create folder"
            >
              <FolderPlus size={14} />
            </button>
          </form>
        </aside>

        {/* Center Resource List / Grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
          {/* Toolbar */}
          <div
            className="admin-card"
            style={{
              padding: 12,
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmittedSearch(search);
                setPage(1);
              }}
              style={{ display: 'flex', gap: 6, flex: 1, minWidth: 200 }}
            >
              <div style={{ position: 'relative', flex: 1 }}>
                <Search
                  size={14}
                  style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }}
                />
                <input
                  className="admin-input"
                  style={{ paddingLeft: 30, fontSize: 13 }}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, filename..."
                />
              </div>
              <button type="submit" className="admin-btn admin-btn-secondary">
                Search
              </button>
            </form>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                className="admin-input"
                style={{ width: 120, fontSize: 12.5 }}
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                placeholder="Filter tag..."
              />
              <select
                className="admin-input"
                style={{ width: 140, fontSize: 12.5 }}
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
              >
                <option value="">All Visibility</option>
                <option value="course_restricted">Course Restricted</option>
                <option value="private">Private</option>
                <option value="public">Public</option>
              </select>
              <select
                className="admin-input"
                style={{ width: 135, fontSize: 12.5 }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="date_desc">Newest</option>
                <option value="name_asc">Name (A-Z)</option>
                <option value="size_desc">Largest</option>
                <option value="type_asc">File Type</option>
              </select>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(e) => setIncludeArchived(e.target.checked)}
                />
                <span>Archived</span>
              </label>
              <button
                type="button"
                className="admin-action-btn"
                onClick={() => setViewMode((m) => (m === 'grid' ? 'list' : 'grid'))}
                title="Toggle Grid/List View"
              >
                {viewMode === 'grid' ? <List size={16} /> : <Grid size={16} />}
              </button>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 && (
            <div
              className="admin-card"
              style={{
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
                background: '#f0fdf4',
                borderColor: '#a7f3d0',
              }}
            >
              <strong style={{ fontSize: 13, color: '#065f46' }}>
                {selectedIds.length} selected
              </strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  className="admin-input"
                  style={{ width: 140, fontSize: 12 }}
                  value={bulkFolderTarget}
                  onChange={(e) => setBulkFolderTarget(e.target.value)}
                >
                  <option value="">Root Library</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  style={{ fontSize: 12, padding: '5px 10px' }}
                  onClick={handleBulkMove}
                >
                  Move
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  style={{ fontSize: 12, padding: '5px 10px' }}
                  onClick={handleBulkArchive}
                >
                  <Archive size={13} /> Archive
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  style={{ fontSize: 12, padding: '5px 10px', color: '#dc2626' }}
                  onClick={handleBulkDelete}
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          )}

          {/* Resources Content */}
          {loading ? (
            <div className="admin-card" style={{ padding: 36, textAlign: 'center' }}>
              <Loader2 className="spinner" size={18} /> Loading resource library...
            </div>
          ) : resources.length === 0 ? (
            <div className="admin-card" style={{ padding: 36, textAlign: 'center' }}>
              <p style={{ margin: '0 0 12px', color: '#64748b' }}>
                No resources match your current filters.
              </p>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() => setUploaderOpen(true)}
              >
                <Upload size={14} /> Upload Resource
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: 12,
              }}
            >
              {resources.map((res) => {
                const Icon = CATEGORY_ICON[res.category] || FileText;
                const isSelected = selectedIds.includes(res.id);
                const isActive = selectedResource?.id === res.id;
                return (
                  <div
                    key={res.id}
                    className="admin-card"
                    style={{
                      padding: 14,
                      borderColor: isActive ? '#046848' : undefined,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                    onClick={() => setSelectedResource(res)}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 8,
                            background: '#ecfdf5',
                            color: '#046848',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon size={17} />
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelect(res.id);
                          }}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
                        >
                          {isSelected ? <CheckSquare size={16} color="#046848" /> : <Square size={16} />}
                        </button>
                      </div>
                      <strong style={{ display: 'block', fontSize: 13.5, color: '#05192d', marginBottom: 3 }}>
                        {res.title}
                      </strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>
                        .{(res.file_type || 'file').toUpperCase()} · {formatBytes(res.file_size_bytes)}
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{res.folder?.name || 'Root'}</span>
                      <span>{res.archived_at ? 'Archived' : res.visibility.replace('_', ' ')}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="admin-card" style={{ padding: 0, overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 32 }} />
                    <th>Resource</th>
                    <th>Category</th>
                    <th>Size</th>
                    <th>Folder</th>
                    <th>Visibility</th>
                  </tr>
                </thead>
                <tbody>
                  {resources.map((res) => (
                    <tr
                      key={res.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedResource(res)}
                    >
                      <td
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelect(res.id);
                        }}
                      >
                        {selectedIds.includes(res.id) ? (
                          <CheckSquare size={15} color="#046848" />
                        ) : (
                          <Square size={15} color="#94a3b8" />
                        )}
                      </td>
                      <td>
                        <strong>{res.title}</strong>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>{res.original_filename}</div>
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>{res.category}</td>
                      <td>{formatBytes(res.file_size_bytes)}</td>
                      <td>{res.folder?.name || 'Root'}</td>
                      <td style={{ textTransform: 'capitalize' }}>{res.visibility.replace('_', ' ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalCount > 24 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span style={{ fontSize: 13, alignSelf: 'center' }}>Page {page}</span>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={page * 24 >= totalCount}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Details & Safe Preview Drawer */}
        {selectedResource && (
          <ResourceDetailsDrawer
            resource={selectedResource}
            folders={folders}
            onClose={() => setSelectedResource(null)}
            onUpdated={(updated) => {
              setSelectedResource(updated);
              triggerReload();
            }}
            onDeleted={() => {
              setSelectedResource(null);
              triggerReload();
            }}
          />
        )}
      </div>

      {uploaderOpen && (
        <ResourceLibraryUploader
          folders={folders}
          defaultFolderId={folderId}
          userId={user?.id}
          onClose={() => setUploaderOpen(false)}
          onUploaded={() => {
            triggerReload();
          }}
        />
      )}
    </div>
  );
}
