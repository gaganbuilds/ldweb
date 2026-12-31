import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { courseMarketplaceService } from '../../services/courseMarketplaceService';
import CourseCard from '../components/CourseCard';

const PAGE_SIZE = 9;
const MAX_VISIBLE_CHIPS = 14;

export default function ExploreCoursesPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [enrollmentsBySlug, setEnrollmentsBySlug] = useState({});

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [categorySlug, setCategorySlug] = useState(searchParams.get('category') || 'all');
  const [level, setLevel] = useState('');
  const [accessType, setAccessType] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [page, setPage] = useState(1);
  const [showAllChips, setShowAllChips] = useState(false);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [missingTable, setMissingTable] = useState(false);

  useEffect(() => {
    courseMarketplaceService.getCategories().then((catRes) => {
      setCategories(catRes.data || []);
      if (catRes.missingTable) setMissingTable(true);
    });
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setEnrollmentsBySlug({});
      return;
    }
    courseMarketplaceService.getMyLearningEnrollments(user.id).then((res) => {
      const map = {};
      for (const item of res?.data || []) {
        if (item.course_slug && !map[item.course_slug]) {
          map[item.course_slug] = item;
        }
      }
      setEnrollmentsBySlug(map);
    });
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const res = await courseMarketplaceService.getMarketplaceCourses({
        search,
        categorySlug,
        level,
        accessType,
        sortBy,
        page,
        pageSize: PAGE_SIZE,
      });
      if (!active) return;
      setCourses(res.data || []);
      setTotalCount(res.totalCount || 0);
      if (res.missingTable) setMissingTable(true);
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [search, categorySlug, level, accessType, sortBy, page]);

  const hasActiveFilters =
    Boolean(search.trim()) || categorySlug !== 'all' || Boolean(level) || Boolean(accessType);

  const clearFilters = () => {
    setSearch('');
    setCategorySlug('all');
    setLevel('');
    setAccessType('');
    setSortBy('featured');
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const visibleCategories = showAllChips
    ? categories
    : categories.slice(0, MAX_VISIBLE_CHIPS);
  const hiddenChipsCount = Math.max(0, categories.length - MAX_VISIBLE_CHIPS);

  return (
    <div className="ld-cat-wrap">
      {/* 1. Topic Filter Chips */}
      <div className="ld-cat-chips" role="group" aria-label="Course topics">
        <button
          type="button"
          className={`ld-cat-chip ${categorySlug === 'all' ? 'active' : ''}`}
          onClick={() => {
            setCategorySlug('all');
            setPage(1);
          }}
        >
          All
        </button>
        {visibleCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`ld-cat-chip ${categorySlug === cat.slug ? 'active' : ''}`}
            onClick={() => {
              setCategorySlug(cat.slug);
              setPage(1);
            }}
          >
            {cat.name}
          </button>
        ))}
        {hiddenChipsCount > 0 && !showAllChips && (
          <button
            type="button"
            className="ld-cat-chip"
            onClick={() => setShowAllChips(true)}
            aria-label={`Show ${hiddenChipsCount} more topics`}
          >
            +{hiddenChipsCount}
          </button>
        )}
      </div>

      {/* 2. Catalogue Toolbar */}
      <div className="ld-cat-toolbar">
        <div className="ld-cat-count">
          {totalCount} {totalCount === 1 ? 'Course' : 'Courses'}
        </div>

        <div className="ld-cat-controls">
          <div className="ld-cat-search">
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b',
                pointerEvents: 'none',
              }}
            />
            <input
              type="search"
              placeholder="Search courses..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="Search courses"
            />
          </div>

          <select
            className="ld-cat-select"
            value={categorySlug}
            onChange={(e) => {
              setCategorySlug(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by topic"
          >
            <option value="all">Topic</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`ld-cat-filter-btn ${
              moreFiltersOpen || level || accessType || sortBy !== 'featured' ? 'active' : ''
            }`}
            onClick={() => setMoreFiltersOpen((v) => !v)}
          >
            <SlidersHorizontal size={14} />
            <span>More filters</span>
          </button>
        </div>
      </div>

      {/* Expandable More Filters Bar */}
      {moreFiltersOpen && (
        <div className="ld-cat-more-panel">
          <select
            className="ld-cat-select"
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by skill level"
          >
            <option value="">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            className="ld-cat-select"
            value={accessType}
            onChange={(e) => {
              setAccessType(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by access type"
          >
            <option value="">All Access Types</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
            <option value="membership">Membership</option>
            <option value="coming_soon">Coming Soon</option>
          </select>

          <select
            className="ld-cat-select"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            aria-label="Sort courses"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Recently Added</option>
            <option value="az">Sort: Alphabetical (A–Z)</option>
          </select>

          {hasActiveFilters && (
            <button type="button" className="ld-secondary-btn" onClick={clearFilters}>
              <RotateCcw size={13} /> Clear Filters
            </button>
          )}
        </div>
      )}

      {missingTable && (
        <div className="ld-alert info">
          Course marketplace tables are not created yet. Run{' '}
          <strong>setup_phase2_course_marketplace.sql</strong> in your Supabase SQL Editor to load
          the course catalog.
        </div>
      )}

      {/* 3. Three-Column Course Grid */}
      {loading ? (
        <div className="ld-cat-grid">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="ld-course-card-v2"
              style={{ height: 260, background: '#eef2f5' }}
            />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="ld-card ld-empty-state">
          <Compass size={28} color="#046848" />
          <h4>No matching courses found</h4>
          <p>Try adjusting your search keywords or clearing active filters.</p>
          {hasActiveFilters && (
            <button
              type="button"
              className="ld-primary-btn"
              style={{ width: 'auto' }}
              onClick={clearFilters}
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="ld-cat-grid">
            {courses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                enrollment={enrollmentsBySlug[course.slug] || null}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 12,
                marginTop: 10,
              }}
            >
              <button
                type="button"
                className="ld-secondary-btn"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span style={{ fontSize: 13, color: '#5b6b63' }}>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="ld-secondary-btn"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
