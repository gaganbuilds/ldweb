import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Calendar, Search, Tag } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SEOHead from '../components/SEOHead';
import { supabase } from '../admin/services/supabase';

const PILLAR_TOPICS = [
  { label: 'Artificial Intelligence', to: '/ai-for-students' },
  { label: 'Generative AI Roadmap', to: '/roadmaps/generative-ai' },
  { label: 'Python Programming', to: '/python-bootcamp' },
  { label: 'Data Science', to: '/data-science' },
  { label: 'Python Full Stack', to: '/courses/python-full-stack-development' },
  { label: 'Machine Learning', to: '/programs/machine-learning' },
];

export default function BlogIndexPage() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    let active = true;
    const load = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('blogs')
        .select('id, title, slug, excerpt, featured_image_url, published_at, created_at, category:categories(name, slug)')
        .eq('status', 'published')
        .order('published_at', { ascending: false });
      if (active) {
        setBlogs(data || []);
        setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    blogs.forEach((b) => {
      if (b.category?.name) set.add(b.category.name);
    });
    return Array.from(set);
  }, [blogs]);

  const filtered = useMemo(() => {
    return blogs.filter((b) => {
      if (selectedCategory !== 'All' && b.category?.name !== selectedCategory) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          (b.title || '').toLowerCase().includes(q) ||
          (b.excerpt || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [blogs, selectedCategory, search]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8fafc', color: '#0f172a' }}>
      <SEOHead
        title="LearnDepth Bytes | AI, Python, Data Science & Career Guides"
        description="Practical tutorials, learning roadmaps, and career preparation articles on Artificial Intelligence, Python, Machine Learning, Data Science, and Full Stack Development."
        canonicalUrl="https://learndepthacademy.com/blog"
        routePath="/blog"
        breadcrumbs={[
          { name: 'Home', url: 'https://learndepthacademy.com/' },
          { name: 'Blog', url: 'https://learndepthacademy.com/blog' },
        ]}
      />
      <Navbar />

      <main style={{ flex: 1, maxWidth: 1160, width: '100%', margin: '0 auto', padding: '40px 20px 64px' }}>
        <header style={{ marginBottom: 32 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#046848', background: '#ecfdf5', padding: '5px 12px', borderRadius: 999, marginBottom: 12 }}>
            <BookOpen size={14} /> LearnDepth Bytes
          </span>
          <h1 style={{ margin: '0 0 10px', fontSize: 'clamp(1.8rem, 3.2vw, 2.5rem)', color: '#05192d', lineHeight: 1.2 }}>
            Technology Tutorials, Roadmaps &amp; Career Guides
          </h1>
          <p style={{ margin: 0, fontSize: 16, color: '#475569', maxWidth: 720, lineHeight: 1.6 }}>
            Explore practical guides on Artificial Intelligence, Python programming, Data Science, Machine Learning, and Full Stack Development.
          </p>
        </header>

        {/* Topic Cluster Pillars */}
        <section aria-label="Learning topic pillars" style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#475569', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Explore Learning Tracks
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {PILLAR_TOPICS.map((topic) => (
              <Link
                key={topic.to}
                to={topic.to}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 999,
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  color: '#05192d',
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                {topic.label} <ArrowRight size={13} color="#046848" />
              </Link>
            ))}
          </div>
        </section>

        {/* Filter & Search Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 24 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 999,
                  border: '1px solid',
                  borderColor: selectedCategory === cat ? '#046848' : '#cbd5e1',
                  background: selectedCategory === cat ? '#046848' : '#ffffff',
                  color: selectedCategory === cat ? '#ffffff' : '#334155',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: 260 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="search"
              placeholder="Search articles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px 9px 36px',
                borderRadius: 10,
                border: '1px solid #cbd5e1',
                fontSize: 13.5,
                background: '#ffffff',
              }}
            />
          </div>
        </div>

        {/* Articles Grid */}
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#64748b' }}>Loading articles...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', background: '#ffffff', borderRadius: 14, border: '1px solid #e2e8f0' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>No articles found</h2>
            <p style={{ margin: '0 0 16px', color: '#64748b', fontSize: 14 }}>
              Try another search term or explore our structured learning paths.
            </p>
            <Link to="/courses/python-full-stack-development" style={{ color: '#046848', fontWeight: 700, textDecoration: 'none' }}>
              Explore Courses →
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
            {filtered.map((article) => (
              <article
                key={article.id}
                style={{
                  background: '#ffffff',
                  borderRadius: 14,
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {article.featured_image_url && (
                  <Link to={`/blog/${article.slug}`}>
                    <img
                      src={article.featured_image_url}
                      alt={article.title}
                      loading="lazy"
                      style={{ width: '100%', height: 180, objectFit: 'cover', display: 'block' }}
                    />
                  </Link>
                )}
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                      {article.category?.name && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#046848', fontWeight: 600 }}>
                          <Tag size={12} /> {article.category.name}
                        </span>
                      )}
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={12} /> {new Date(article.published_at || article.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h2 style={{ margin: '0 0 8px', fontSize: 17, lineHeight: 1.35, color: '#05192d' }}>
                      <Link to={`/blog/${article.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {article.title}
                      </Link>
                    </h2>
                    {article.excerpt && (
                      <p style={{ margin: 0, fontSize: 13.5, color: '#475569', lineHeight: 1.5 }}>
                        {article.excerpt}
                      </p>
                    )}
                  </div>

                  <Link
                    to={`/blog/${article.slug}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700, color: '#046848', textDecoration: 'none' }}
                  >
                    Read Article <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
