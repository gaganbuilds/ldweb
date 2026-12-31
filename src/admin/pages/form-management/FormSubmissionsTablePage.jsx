import { useContext, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Download,
  Eye,
  FileSpreadsheet,
  Loader2,
  RefreshCcw,
  Search,
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import {
  FORM_CATEGORIES,
  SUBMISSION_STATUSES,
  getCategoryMeta,
  getStatusMeta,
} from '../../data/formRegistry';
import { formManagementService } from '../../services/formManagementService';
import SubmissionDetailDrawer from './SubmissionDetailDrawer';
import '../../styles/admin.css';

const PAGE_SIZE = 15;

export default function FormSubmissionsTablePage({
  defaultCategory = 'all',
  title = 'All Submissions',
  subtitle = 'Centralized enquiry & lead pipeline across all public forms',
}) {
  const { user, profile } = useContext(AuthContext);
  const currentAdmin = useMemo(
    () => ({ id: user?.id, full_name: profile?.full_name, email: profile?.email || user?.email }),
    [user, profile]
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [adminUsers, setAdminUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [missingTable, setMissingTable] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(defaultCategory);
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [assignedAdminId, setAssignedAdminId] = useState(searchParams.get('assigned') || '');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkAdminId, setBulkAdminId] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [activeSubmission, setActiveSubmission] = useState(null);

  // Sync category when switching between sidebar submenu routes
  useEffect(() => {
    setCategory(defaultCategory);
    setPage(1);
    setSelectedIds([]);
  }, [defaultCategory]);

  // Sync initial query params from overview/notification links
  useEffect(() => {
    const statusParam = searchParams.get('status');
    const assignedParam = searchParams.get('assigned');
    if (statusParam !== null) setStatus(statusParam);
    if (assignedParam !== null) setAssignedAdminId(assignedParam);
  }, [searchParams]);

  const loadAdmins = async () => {
    const { data } = await formManagementService.getAdminUsers();
    setAdminUsers(data || []);
  };

  const loadSubmissions = async () => {
    setLoading(true);
    setError('');
    const res = await formManagementService.getSubmissions({
      category,
      status,
      assignedAdminId,
      fromDate,
      toDate,
      search,
      sortBy,
      sortDir,
      page,
      pageSize: PAGE_SIZE,
    });
    if (res.error) {
      setMissingTable(res.missingTable);
      setError(
        res.missingTable
          ? 'Centralized table form_submissions is not created yet. Run setup_form_management.sql in Supabase SQL Editor.'
          : 'Could not load form submissions.'
      );
      setRows([]);
      setTotalCount(0);
    } else {
      setMissingTable(false);
      setRows(res.data);
      setTotalCount(res.totalCount);

      const openId = searchParams.get('id');
      if (openId) {
        const found = res.data.find((r) => r.id === openId);
        if (found) {
          setActiveSubmission(found);
          if (!found.is_read) {
            formManagementService.markAsRead(found.id);
          }
        }
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  useEffect(() => {
    loadSubmissions();
  }, [category, status, assignedAdminId, fromDate, toDate, sortBy, sortDir, page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadSubmissions();
  };

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
    setPage(1);
  };

  const allOnPageSelected = rows.length > 0 && rows.every((r) => selectedIds.includes(r.id));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(rows.map((r) => r.id));
    }
  };

  const toggleRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedRows = rows.filter((r) => selectedIds.includes(r.id));

  const handleBulkStatus = async () => {
    if (!bulkStatus || selectedRows.length === 0) return;
    setBulkBusy(true);
    const { error: err } = await formManagementService.bulkUpdateStatus(
      selectedRows,
      bulkStatus,
      currentAdmin
    );
    setBulkBusy(false);
    if (err) {
      setError('Bulk status update failed.');
      return;
    }
    setBulkStatus('');
    setSelectedIds([]);
    loadSubmissions();
  };

  const handleBulkAssign = async () => {
    if (!bulkAdminId || selectedRows.length === 0) return;
    const targetAdmin =
      bulkAdminId === 'unassign' ? null : adminUsers.find((a) => a.id === bulkAdminId) || null;
    setBulkBusy(true);
    const { error: err } = await formManagementService.bulkAssignAdmin(
      selectedRows,
      targetAdmin,
      currentAdmin
    );
    setBulkBusy(false);
    if (err) {
      setError('Bulk assignment failed.');
      return;
    }
    setBulkAdminId('');
    setSelectedIds([]);
    loadSubmissions();
  };

  const handleExport = async (format, onlySelected = false) => {
    if (onlySelected && selectedRows.length > 0) {
      formManagementService.exportSubmissions(selectedRows, format, `selected_${category}`);
      return;
    }
    const { data } = await formManagementService.getAllForExport({
      category,
      status,
      assignedAdminId,
      fromDate,
      toDate,
      search,
      sortBy,
      sortDir,
    });
    if (data && data.length > 0) {
      formManagementService.exportSubmissions(data, format, `enquiries_${category}`);
    }
  };

  const openSubmission = async (sub) => {
    setActiveSubmission(sub);
    if (!sub.is_read) {
      await formManagementService.markAsRead(sub.id);
      setRows((prev) => prev.map((r) => (r.id === sub.id ? { ...r, is_read: true } : r)));
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">{title}</h1>
          <p className="admin-page-subtitle">{subtitle}</p>
        </div>
        <div className="admin-header-actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="admin-btn admin-btn-secondary"
            onClick={() => handleExport('csv', false)}
            disabled={totalCount === 0}
          >
            <Download size={15} /> Export CSV
          </button>
          <button
            className="admin-btn admin-btn-secondary"
            onClick={() => handleExport('xls', false)}
            disabled={totalCount === 0}
          >
            <FileSpreadsheet size={15} /> Export Excel
          </button>
          <button className="admin-btn admin-btn-secondary" onClick={loadSubmissions} title="Refresh">
            <RefreshCcw size={15} />
          </button>
        </div>
      </div>

      {error && (
        <div className={`admin-alert ${missingTable ? 'warning' : 'error'}`} style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div className="admin-card">
        {/* Filter Bar */}
        <form onSubmit={handleSearchSubmit} className="crm-filter-bar">
          <div className="crm-filter-field crm-filter-search">
            <label>Search</label>
            <div style={{ position: 'relative' }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#9ca3af' }} />
              <input
                className="admin-input"
                style={{ paddingLeft: 32 }}
                placeholder="ID, name, organization, email, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {defaultCategory === 'all' && (
            <div className="crm-filter-field">
              <label>Category</label>
              <select
                className="admin-input"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
              >
                {Object.values(FORM_CATEGORIES).map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="crm-filter-field">
            <label>Status</label>
            <select
              className="admin-input"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              {SUBMISSION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="crm-filter-field">
            <label>Assigned Admin</label>
            <select
              className="admin-input"
              value={assignedAdminId}
              onChange={(e) => {
                setAssignedAdminId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Admins</option>
              <option value="unassigned">Unassigned Only</option>
              {adminUsers.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.full_name || a.email}
                </option>
              ))}
            </select>
          </div>

          <div className="crm-filter-field">
            <label>From</label>
            <input
              type="date"
              className="admin-input"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="crm-filter-field">
            <label>To</label>
            <input
              type="date"
              className="admin-input"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto' }}>
            Search
          </button>
        </form>

        {/* Bulk Actions Bar */}
        {selectedIds.length > 0 && (
          <div className="crm-bulk-bar">
            <span>
              <strong>{selectedIds.length}</strong> selected
            </span>
            <select
              className="admin-input"
              style={{ width: 'auto' }}
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
            >
              <option value="">Bulk Status...</option>
              {SUBMISSION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              disabled={!bulkStatus || bulkBusy}
              onClick={handleBulkStatus}
            >
              Apply Status
            </button>

            <select
              className="admin-input"
              style={{ width: 'auto' }}
              value={bulkAdminId}
              onChange={(e) => setBulkAdminId(e.target.value)}
            >
              <option value="">Bulk Assign...</option>
              <option value="unassign">Unassign</option>
              {adminUsers.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.full_name || a.email}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              disabled={!bulkAdminId || bulkBusy}
              onClick={handleBulkAssign}
            >
              Assign
            </button>

            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => handleExport('csv', true)}
            >
              Export Selected CSV
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => handleExport('xls', true)}
            >
              Export Selected Excel
            </button>
          </div>
        )}

        {/* Table */}
        <div className="admin-table-container" style={{ overflowX: 'auto' }}>
          <table className="admin-table" style={{ minWidth: 1050 }}>
            <thead>
              <tr>
                <th style={{ width: 38 }}>
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all"
                  />
                </th>
                <th className="crm-sortable" onClick={() => toggleSort('submission_code')}>
                  ID <ArrowUpDown size={12} />
                </th>
                <th className="crm-sortable" onClick={() => toggleSort('submitter_name')}>
                  Name <ArrowUpDown size={12} />
                </th>
                <th className="crm-sortable" onClick={() => toggleSort('organization')}>
                  Organization <ArrowUpDown size={12} />
                </th>
                <th>Email & Phone</th>
                <th className="crm-sortable" onClick={() => toggleSort('form_category')}>
                  Category <ArrowUpDown size={12} />
                </th>
                <th className="crm-sortable" onClick={() => toggleSort('created_at')}>
                  Submitted <ArrowUpDown size={12} />
                </th>
                <th className="crm-sortable" onClick={() => toggleSort('status')}>
                  Status <ArrowUpDown size={12} />
                </th>
                <th>Assigned Admin</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 40 }}>
                    <Loader2 className="spinner" size={18} /> Loading submissions...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 36, color: '#6b7280' }}>
                    No submissions match the current filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const catMeta = getCategoryMeta(row.form_category);
                  const stMeta = getStatusMeta(row.status);
                  return (
                    <tr
                      key={row.id}
                      onClick={() => openSubmission(row)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: row.is_read ? undefined : '#f0fdf4',
                      }}
                    >
                      <td onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row.id)}
                          onChange={() => toggleRow(row.id)}
                          aria-label={`Select ${row.submitter_name}`}
                        />
                      </td>
                      <td>
                        <code style={{ fontSize: 12, fontWeight: 700 }}>
                          {row.submission_code || row.id.slice(0, 8)}
                        </code>
                        {!row.is_read && <span className="crm-unread-dot" title="Unread" />}
                      </td>
                      <td>
                        <strong>{row.submitter_name}</strong>
                      </td>
                      <td>{row.organization || <span style={{ color: '#9ca3af' }}>—</span>}</td>
                      <td>
                        <div style={{ fontSize: 13 }}>{row.email}</div>
                        {row.phone && (
                          <div style={{ fontSize: 12, color: '#6b7280' }}>{row.phone}</div>
                        )}
                      </td>
                      <td>
                        <span
                          className="crm-table-pill"
                          style={{ backgroundColor: catMeta.bg, color: catMeta.color }}
                        >
                          {catMeta.shortLabel}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                        {new Date(row.created_at).toLocaleDateString()}
                        <div style={{ color: '#6b7280' }}>
                          {new Date(row.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>
                      <td>
                        <span
                          className="crm-table-pill"
                          style={{ backgroundColor: stMeta.bg, color: stMeta.color }}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td style={{ fontSize: 13 }}>
                        {row.assigned_admin_name || (
                          <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>Unassigned</span>
                        )}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button
                          className="admin-action-btn"
                          title="Inspect submission"
                          onClick={() => openSubmission(row)}
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="crm-pagination">
          <span>
            Showing {rows.length} of {totalCount} submissions
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="admin-btn admin-btn-secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span style={{ fontSize: 13 }}>
              Page {page} of {totalPages}
            </span>
            <button
              className="admin-btn admin-btn-secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {activeSubmission && (
        <SubmissionDetailDrawer
          submission={activeSubmission}
          adminUsers={adminUsers}
          currentAdmin={currentAdmin}
          onClose={() => {
            setActiveSubmission(null);
            if (searchParams.get('id')) {
              const next = new URLSearchParams(searchParams);
              next.delete('id');
              setSearchParams(next);
            }
          }}
          onUpdated={(updated) => {
            setActiveSubmission(updated);
            setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
          }}
        />
      )}

      <style>{`
        .crm-filter-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-bottom:16px}
        .crm-filter-field{display:flex;flex-direction:column;gap:4px;min-width:140px;flex:1}
        .crm-filter-search{min-width:230px;flex:1.5}
        .crm-filter-field label{font-size:12px;font-weight:600;color:#4b5563}
        .crm-bulk-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;padding:10px 12px;margin-bottom:14px;font-size:13px}
        .crm-sortable{cursor:pointer;user-select:none;white-space:nowrap}
        .crm-table-pill{display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap}
        .crm-unread-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#10b981;margin-left:6px}
        .crm-pagination{display:flex;justify-content:space-between;align-items:center;margin-top:14px;font-size:13px;color:#6b7280;flex-wrap:wrap;gap:10px}
      `}</style>
    </div>
  );
}
