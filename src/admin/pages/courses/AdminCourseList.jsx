import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Archive,
  BarChart3,
  Copy,
  Download,
  Edit3,
  Eye,
  Loader2,
  Plus,
  RefreshCcw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  courseBuilderService,
  validateCourseForPublish,
} from '../../../services/courseBuilderService';
import { courseAnalyticsService } from '../../../services/courseAnalyticsService';
import { getAppUrl } from '../../../utils/platformUrls';
import '../../styles/admin.css';

const STATUS_BADGE = {
  published: { bg: '#dcfce7', color: '#15803d', label: 'Published' },
  draft: { bg: '#fef3c7', color: '#92400e', label: 'Draft' },
  unpublished: { bg: '#e2e8f0', color: '#334155', label: 'Unpublished' },
  archived: { bg: '#fee2e2', color: '#991b1b', label: 'Archived' },
};

export default function AdminCourseList() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    published: 0,
    draft: 0,
    unpublished: 0,
    archived: 0,
    recentlyUpdated: 0,
  });
  const [categories, setCategories] = useState([]);
  const [instructors, setInstructors] = useState([]);

  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [instructor, setInstructor] = useState('');
  const [sortBy, setSortBy] = useState('updated');

  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');
  const [error, setError] = useState('');
  const [missingTable, setMissingTable] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);

  const load = () => setRefreshTick((t) => t + 1);

  useEffect(() => {
    let active = true;
    const run = async () => {
      const res = await courseBuilderService.getCourseDashboardData({
        search: submittedSearch,
        status,
        categoryId,
        difficulty,
        instructor,
        sortBy,
      });
      if (!active) return;
      if (res.error) {
        setMissingTable(res.missingTable);
        setError(
          res.missingTable
            ? 'Course tables not created yet. Run setup_phase2_course_marketplace.sql and setup_course_builder_phase1.sql in Supabase.'
            : res.error.message || 'Could not load courses.'
        );
        setCourses([]);
      } else {
        setMissingTable(false);
        setError('');
        setCourses(res.courses || []);
        setStats(res.stats);
        setCategories(res.categories || []);
        setInstructors(res.instructors || []);
      }
      setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [submittedSearch, status, categoryId, difficulty, instructor, sortBy, refreshTick]);

  const handleSearch = (e) => {
    e.preventDefault();
    setLoading(true);
    setSubmittedSearch(search);
    load();
  };

  const handleDuplicate = async (course) => {
    setError('');
    setActionMsg('');
    const { data, error: dupErr } = await courseBuilderService.duplicateCourse(course.id, user?.id);
    if (dupErr || !data) {
      setError(dupErr?.message || 'Could not duplicate course.');
      return;
    }
    setActionMsg(`Duplicated "${course.title}" as "${data.title}" (Draft).`);
    load();
  };

  const handleTogglePublish = async (course) => {
    setError('');
    setActionMsg('');
    if (course.publication_status !== 'published') {
      const check = validateCourseForPublish(course);
      if (!check.valid) {
        setError(`Cannot publish "${course.title}": ${check.errors.join(' ')}`);
        return;
      }
      const { error: pubErr } = await courseBuilderService.setCourseStatus(
        course.id,
        'published',
        user?.id
      );
      if (pubErr) {
        setError(pubErr.message || 'Could not publish course.');
        return;
      }
      setActionMsg(`Published "${course.title}".`);
    } else {
      const { error: unpubErr } = await courseBuilderService.setCourseStatus(
        course.id,
        'unpublished',
        user?.id
      );
      if (unpubErr) {
        setError(unpubErr.message || 'Could not unpublish course.');
        return;
      }
      setActionMsg(`Unpublished "${course.title}".`);
    }
    load();
  };

  const handleArchiveToggle = async (course) => {
    setError('');
    setActionMsg('');
    const next = course.publication_status === 'archived' ? 'draft' : 'archived';
    const { error: archErr } = await courseBuilderService.setCourseStatus(
      course.id,
      next,
      user?.id
    );
    if (archErr) {
      setError(archErr.message || 'Could not update archive status.');
      return;
    }
    setActionMsg(
      next === 'archived'
        ? `Archived "${course.title}".`
        : `Restored "${course.title}" to Draft.`
    );
    load();
  };

  const handleDelete = async (course) => {
    setError('');
    setActionMsg('');
    if (
      !window.confirm(
        `Delete "${course.title}"? Courses with student enrollments or certificates cannot be deleted.`
      )
    ) {
      return;
    }
    const { blocked, error: delErr } = await courseBuilderService.safeDeleteCourse(course);
    if (delErr) {
      setError(delErr.message || 'Could not delete course.');
      if (blocked) return;
      return;
    }
    setActionMsg(`Deleted "${course.title}".`);
    load();
  };

  const toggleSelectCourse = (courseId) => {
    setSelectedIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    if (action === 'set_category' && !bulkCategoryId) {
      setError('Select a category first for bulk category assignment.');
      return;
    }
    if (
      !window.confirm(
        `Apply "${action.replace('_', ' ')}" to ${selectedIds.length} selected course(s)? Student enrollments and history are preserved.`
      )
    ) {
      return;
    }
    setBulkBusy(true);
    setError('');
    setActionMsg('');
    const { data, error: bulkErr } = await courseAnalyticsService.bulkUpdateCoursesSafe(
      selectedIds,
      action,
      bulkCategoryId || null
    );
    setBulkBusy(false);
    if (bulkErr) {
      setError(bulkErr.message || 'Bulk action failed.');
      return;
    }
    setActionMsg(`Updated ${data?.affected ?? selectedIds.length} course(s) (${action}).`);
    setSelectedIds([]);
    load();
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Course Management</h1>
          <p className="admin-page-subtitle">
            Author, organize, duplicate, publish, and manage LearnDepth Academy courses
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link
            to="/admin/courses/new"
            className="admin-btn admin-btn-primary"
            style={{ textDecoration: 'none', width: 'auto' }}
          >
            <Plus size={16} /> Create Course
          </Link>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={load} title="Refresh">
            <RefreshCcw size={16} />
          </button>
        </div>
      </div>

      {/* Real Database-Backed KPI Summary */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 12,
          marginBottom: 18,
        }}
      >
        {[
          { label: 'Total Courses', value: stats.total },
          { label: 'Published', value: stats.published },
          { label: 'Drafts', value: stats.draft },
          { label: 'Unpublished', value: stats.unpublished },
          { label: 'Archived', value: stats.archived },
          { label: 'Updated (7d)', value: stats.recentlyUpdated },
        ].map((kpi) => (
          <div key={kpi.label} className="admin-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>{kpi.label}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#05192d', marginTop: 4 }}>
              {loading ? '—' : kpi.value}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div
          className={`admin-alert ${missingTable ? 'warning' : 'error'}`}
          style={{ marginBottom: 16 }}
        >
          {error}
        </div>
      )}

      {actionMsg && (
        <div className="admin-alert success" style={{ marginBottom: 16 }}>
          {actionMsg}
        </div>
      )}

      <div className="admin-card">
        <form
          onSubmit={handleSearch}
          style={{
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 18,
            alignItems: 'flex-end',
          }}
        >
          <div style={{ flex: 1, minWidth: 210, position: 'relative' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: 10, top: 11, color: '#9ca3af' }}
            />
            <input
              className="admin-input"
              style={{ paddingLeft: 32 }}
              placeholder="Search course title or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="admin-input"
            style={{ width: 145 }}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="unpublished">Unpublished</option>
            <option value="archived">Archived</option>
          </select>

          <select
            className="admin-input"
            style={{ width: 165 }}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            className="admin-input"
            style={{ width: 145 }}
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          {instructors.length > 0 && (
            <select
              className="admin-input"
              style={{ width: 160 }}
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
            >
              <option value="">All Instructors</option>
              {instructors.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          )}

          <select
            className="admin-input"
            style={{ width: 160 }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="updated">Sort: Last Updated</option>
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="az">Sort: A–Z</option>
          </select>

          <button type="submit" className="admin-btn admin-btn-primary" style={{ width: 'auto' }}>
            Search
          </button>
        </form>

        {selectedIds.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              padding: '10px 14px',
              marginBottom: 12,
              borderRadius: 10,
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
            }}
          >
            <strong style={{ fontSize: 13, color: '#065f46' }}>
              {selectedIds.length} course(s) selected
            </strong>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={bulkBusy}
                onClick={() => handleBulkAction('unpublish')}
              >
                Bulk Unpublish
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={bulkBusy}
                onClick={() => handleBulkAction('archive')}
              >
                Bulk Archive
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                disabled={bulkBusy}
                onClick={() => handleBulkAction('restore')}
              >
                Bulk Restore
              </button>
              <select
                className="admin-input"
                style={{ width: 160, padding: '5px 8px', fontSize: 12 }}
                value={bulkCategoryId}
                onChange={(e) => setBulkCategoryId(e.target.value)}
              >
                <option value="">Assign category...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                disabled={bulkBusy || !bulkCategoryId}
                onClick={() => handleBulkAction('set_category')}
              >
                Apply Category
              </button>
            </div>
          </div>
        )}

        <div className="admin-table-container" style={{ overflowX: 'auto' }}>
          <table className="admin-table" style={{ minWidth: 1120 }}>
            <thead>
              <tr>
                <th style={{ width: 34 }}>
                  <input
                    type="checkbox"
                    checked={courses.length > 0 && selectedIds.length === courses.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? courses.map((c) => c.id) : [])
                    }
                  />
                </th>
                <th>Course</th>
                <th>Category</th>
                <th>Level</th>
                <th>Instructor</th>
                <th>Enrollments</th>
                <th>Status</th>
                <th>Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 36 }}>
                    <Loader2 className="spinner" size={18} /> Loading courses...
                  </td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: '#6b7280' }}>
                    No courses found.
                  </td>
                </tr>
              ) : (
                courses.map((course) => {
                  const badge = STATUS_BADGE[course.publication_status] || STATUS_BADGE.draft;
                  return (
                    <tr key={course.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(course.id)}
                          onChange={() => toggleSelectCourse(course.id)}
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {course.thumbnail_url ? (
                            <img
                              src={course.thumbnail_url}
                              alt={course.title}
                              style={{
                                width: 44,
                                height: 32,
                                objectFit: 'cover',
                                borderRadius: 6,
                                flexShrink: 0,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 44,
                                height: 32,
                                borderRadius: 6,
                                background: '#e2e8f0',
                                flexShrink: 0,
                              }}
                            />
                          )}
                          <div>
                            <strong
                              style={{ cursor: 'pointer', color: '#05192d' }}
                              onClick={() => navigate(`/admin/courses/${course.id}/builder`)}
                            >
                              {course.title}
                            </strong>
                            <div style={{ fontSize: 12, color: '#6b7280' }}>/{course.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td>{course.category?.name || '—'}</td>
                      <td>{course.difficulty_level}</td>
                      <td>{course.instructor_name || '—'}</td>
                      <td>{course.enrollment_count}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(course)}
                          style={{
                            padding: '3px 10px',
                            borderRadius: 999,
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: 11,
                            fontWeight: 700,
                            background: badge.bg,
                            color: badge.color,
                          }}
                          title="Click to publish or unpublish"
                        >
                          {badge.label}
                        </button>
                      </td>
                      <td style={{ fontSize: 12, color: '#64748b' }}>
                        {course.updated_at
                          ? new Date(course.updated_at).toLocaleDateString()
                          : '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <Link
                            to={`/admin/courses/${course.id}/builder`}
                            className="admin-action-btn"
                            title="Open Course Builder"
                          >
                            <Edit3 size={15} />
                          </Link>
                          <Link
                            to={`/admin/courses/${course.id}/analytics`}
                            className="admin-action-btn"
                            title="Course Analytics"
                          >
                            <BarChart3 size={15} />
                          </Link>
                          <button
                            type="button"
                            className="admin-action-btn"
                            title="Export Course Config JSON"
                            onClick={() => courseAnalyticsService.exportCourseConfigurationJson(course.id)}
                          >
                            <Download size={15} />
                          </button>
                          <a
                            href={getAppUrl(`/courses/${course.slug}`)}
                            target="_blank"
                            rel="noreferrer"
                            className="admin-action-btn"
                            title="Preview course"
                          >
                            <Eye size={15} />
                          </a>
                          <button
                            type="button"
                            className="admin-action-btn"
                            onClick={() => handleDuplicate(course)}
                            title="Duplicate course"
                          >
                            <Copy size={15} />
                          </button>
                          <button
                            type="button"
                            className="admin-action-btn"
                            onClick={() => handleArchiveToggle(course)}
                            title={
                              course.publication_status === 'archived'
                                ? 'Restore to Draft'
                                : 'Archive course'
                            }
                          >
                            {course.publication_status === 'archived' ? (
                              <RotateCcw size={15} />
                            ) : (
                              <Archive size={15} />
                            )}
                          </button>
                          <button
                            type="button"
                            className="admin-action-btn"
                            onClick={() => handleDelete(course)}
                            title="Delete course"
                            style={{ color: '#dc2626' }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
