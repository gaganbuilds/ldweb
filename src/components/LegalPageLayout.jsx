import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUp,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  Link2,
  Printer,
  Search,
  ShieldCheck,
} from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import SEOHead from './SEOHead';
import styles from './LegalPageLayout.module.css';

export default function LegalPageLayout({
  title,
  subtitle,
  badgeText = 'Legal & Trust',
  effectiveDate,
  lastUpdated,
  seoTitle,
  seoDescription,
  canonicalUrl,
  routePath,
  draftNotice,
  sections = [],
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeId, setActiveId] = useState(sections[0]?.id || '');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [showBackTop, setShowBackTop] = useState(false);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.searchText || '').toLowerCase().includes(q)
    );
  }, [sections, searchQuery]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [routePath]);

  useEffect(() => {
    const onScroll = () => {
      setShowBackTop(window.scrollY > 420);
      const scrollPos = window.scrollY + 140;
      let current = sections[0]?.id || '';
      for (const sec of sections) {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= scrollPos) {
          current = sec.id;
        }
      }
      if (current) setActiveId(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [sections]);

  const handleCopySectionLink = (secId) => {
    const url = `${window.location.origin}${window.location.pathname}#${secId}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(secId);
    setTimeout(() => setCopiedId(''), 1800);
  };

  return (
    <div className={styles.pageRoot}>
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        canonicalUrl={canonicalUrl}
        routePath={routePath}
        breadcrumbs={[
          { name: 'Home', url: 'https://learndepthacademy.com/' },
          { name: title, url: canonicalUrl },
        ]}
      />

      <Navbar />

      <header className={styles.hero}>
        <div className={styles.heroGrid} aria-hidden="true" />
        <div className={styles.heroInner}>
          <div className={styles.badge}>
            <ShieldCheck size={14} /> {badgeText}
          </div>
          <h1 className={styles.heroTitle}>{title}</h1>
          <p className={styles.heroSubtitle}>{subtitle}</p>
          <div className={styles.metaRow}>
            <span className={styles.metaItem}>
              <Calendar size={14} /> Effective Date: <strong>{effectiveDate}</strong>
            </span>
            <span className={styles.metaItem}>
              <Calendar size={14} /> Last Updated: <strong>{lastUpdated}</strong>
            </span>
            <span>LearnDepth Academy LLP &middot; Building an Employable India</span>
          </div>
        </div>
      </header>

      <div className={styles.mainContainer}>
        <button
          type="button"
          className={styles.mobileTocToggle}
          onClick={() => setMobileTocOpen((v) => !v)}
          aria-expanded={mobileTocOpen}
        >
          <span>Table of Contents ({filteredSections.length})</span>
          {mobileTocOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        <aside
          className={`${styles.sidebar} ${mobileTocOpen ? styles.sidebarOpen : ''}`}
          aria-label="Policy table of contents"
        >
          <div className={styles.searchWrap}>
            <Search size={15} className={styles.searchIcon} />
            <input
              type="search"
              className={styles.searchInput}
              placeholder="Filter sections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search within policy"
            />
          </div>

          <h2 className={styles.tocTitle}>Contents</h2>
          <ul className={styles.tocList}>
            {filteredSections.map((sec) => (
              <li key={sec.id}>
                <a
                  href={`#${sec.id}`}
                  className={`${styles.tocLink} ${activeId === sec.id ? styles.tocLinkActive : ''}`}
                  onClick={() => setMobileTocOpen(false)}
                >
                  {sec.title}
                </a>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className={styles.printBtn}
            onClick={() => window.print()}
          >
            <Printer size={15} /> Print / Save as PDF
          </button>
        </aside>

        <main className={styles.contentArea}>
          {draftNotice && (
            <div className={styles.draftNotice} role="note">
              <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>{draftNotice}</div>
            </div>
          )}

          {filteredSections.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: 15 }}>
              No policy sections matched &ldquo;{searchQuery}&rdquo;.
            </p>
          ) : (
            filteredSections.map((sec) => (
              <section key={sec.id} id={sec.id} className={styles.sectionBlock}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionHeading}>{sec.title}</h2>
                  <button
                    type="button"
                    className={styles.copyLinkBtn}
                    onClick={() => handleCopySectionLink(sec.id)}
                    aria-label={`Copy link to ${sec.title}`}
                  >
                    {copiedId === sec.id ? <Check size={13} /> : <Link2 size={13} />}
                    <span>{copiedId === sec.id ? 'Copied' : 'Copy link'}</span>
                  </button>
                </div>
                <div className={styles.sectionBody}>{sec.content}</div>
              </section>
            ))
          )}
        </main>
      </div>

      {showBackTop && (
        <button
          type="button"
          className={styles.backToTop}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
        >
          <ArrowUp size={15} /> Top
        </button>
      )}

      <Footer />
    </div>
  );
}
