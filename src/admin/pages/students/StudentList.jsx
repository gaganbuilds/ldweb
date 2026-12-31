import { useEffect, useState } from 'react';
import { Eye, Loader2, RefreshCcw, Search, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { studentService } from '../../../services/studentService';
import '../../styles/admin.css';

export default function StudentList() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    const { data, error: fetchErr } = await studentService.getStudents({
      search,
      status: statusFilter,
    });
    if (fetchErr) {
      setError('Could not load student accounts. Ensure setup_phase1_student_platform.sql has been executed.');
      setStudents([]);
    } else {
      setStudents(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    load();
  };

  const handleToggleStatus = async (student) => {
    const nextStatus = student.status === 'inactive' ? 'active' : 'inactive';
    setBusyId(student.id);
    const { data, error: upErr } = await studentService.setStudentStatus(student.id, nextStatus);
    setBusyId(null);
    if (upErr) {
      setError('Could not update student status.');
      return;
    }
    setStudents((prev) => prev.map((s) => (s.id === student.id ? data : s)));
    if (selected?.id === student.id) setSelected(data);
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Student Management</h1>
          <p className="admin-page-subtitle">
            View registered student accounts, authentication providers, and account status
          </p>
        </div>
        <button className="admin-btn admin-btn-secondary" onClick={load} title="Refresh">
          <RefreshCcw size={16} />
        </button>
      </div>

      {error && (
        <div className="admin-alert error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div className="admin-card">
        <form
          onSubmit={handleSearchSubmit}
          style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18, alignItems: 'flex-end' }}
        >
          <div style={{ flex: 1, minWidth: 220, position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#9ca3af' }} />
            <input
              className="admin-input"
              style={{ paddingLeft: 32 }}
              placeholder="Search by student name, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="admin-input"
            style={{ width: 170 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto' }}>
            Search
          </button>
        </form>

        <div className="admin-table-container" style={{ overflowX: 'auto' }}>
          <table className="admin-table" style={{ minWidth: 880 }}>
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Auth Method</th>
                <th>Registered</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 36 }}>
                    <Loader2 className="spinner" size={18} /> Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: '#6b7280' }}>
                    No registered students found.
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr key={st.id}>
                    <td>
                      <strong>{st.full_name || 'Learner'}</strong>
                      {st.college_or_company && (
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{st.college_or_company}</div>
                      )}
                    </td>
                    <td>{st.email}</td>
                    <td>{st.phone || '—'}</td>
                    <td style={{ textTransform: 'capitalize' }}>{st.auth_provider || 'email'}</td>
                    <td>{st.created_at ? new Date(st.created_at).toLocaleDateString() : '—'}</td>
                    <td>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 600,
                          background: st.status === 'inactive' ? '#fee2e2' : '#dcfce7',
                          color: st.status === 'inactive' ? '#b91c1c' : '#15803d',
                        }}
                      >
                        {st.status === 'inactive' ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="admin-action-btn"
                        title="View student profile"
                        onClick={() => setSelected(st)}
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        className="admin-btn admin-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: 12 }}
                        disabled={busyId === st.id}
                        onClick={() => handleToggleStatus(st)}
                      >
                        {st.status === 'inactive' ? (
                          <>
                            <ShieldCheck size={13} /> Activate
                          </>
                        ) : (
                          <>
                            <ShieldAlert size={13} /> Deactivate
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.5)',
            zIndex: 2000,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <aside
            style={{
              width: 'min(480px, 100%)',
              background: '#fff',
              height: '100%',
              padding: 24,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Student Profile</h2>
              <button className="admin-icon-btn" onClick={() => setSelected(null)}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 12, fontSize: 13 }}>
              <div>
                <span style={{ color: '#6b7280', display: 'block' }}>Full Name</span>
                <strong>{selected.full_name || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6b7280', display: 'block' }}>Email</span>
                <strong>{selected.email}</strong>
              </div>
              <div>
                <span style={{ color: '#6b7280', display: 'block' }}>Phone</span>
                <strong>{selected.phone || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6b7280', display: 'block' }}>College / Company</span>
                <strong>{selected.college_or_company || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6b7280', display: 'block' }}>Learning Goal</span>
                <strong>{selected.learning_goal || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6b7280', display: 'block' }}>Auth Provider</span>
                <strong style={{ textTransform: 'capitalize' }}>
                  {selected.auth_provider || 'email'}
                </strong>
              </div>
              <div>
                <span style={{ color: '#6b7280', display: 'block' }}>Email Verified</span>
                <strong>{selected.email_verified ? 'Yes' : 'No'}</strong>
              </div>
              <div>
                <span style={{ color: '#6b7280', display: 'block' }}>Registered At</span>
                <strong>
                  {selected.created_at ? new Date(selected.created_at).toLocaleString() : '—'}
                </strong>
              </div>
              <div>
                <span style={{ color: '#6b7280', display: 'block' }}>Status</span>
                <strong style={{ textTransform: 'capitalize' }}>{selected.status || 'active'}</strong>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
