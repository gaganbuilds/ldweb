import { useState } from 'react';
import { ChevronRight, ChevronLeft, ArrowRight } from 'lucide-react';
import { CATALOG_GROUPS, CATALOG_SUBMENUS } from '../data/catalogData';
import styles from './CatalogMegaMenu.module.css';

export default function MobileCatalogMenu({ onCloseDrawer }) {
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);

  if (selectedCategoryId) {
    const submenu = CATALOG_SUBMENUS[selectedCategoryId];
    return (
      <div className={styles.mobileCatalogRoot}>
        <button
          type="button"
          className={styles.mobileBackBtn}
          onClick={() => setSelectedCategoryId(null)}
        >
          <ChevronLeft size={16} />
          <span>Back to Catalog</span>
        </button>

        <div className={styles.mobileSubTitle}>{submenu.title}</div>

        {submenu.items.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target={item.external ? '_blank' : undefined}
            rel={item.external ? 'noopener noreferrer' : undefined}
            className={styles.mobileSubLink}
            onClick={onCloseDrawer}
          >
            <span>{item.label}</span>
            <ChevronRight size={15} />
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.mobileCatalogRoot}>
      {CATALOG_GROUPS.map((group) => (
        <div key={group.id}>
          <div className={styles.mobileGroupHeader}>{group.title}</div>
          {group.items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.mobileCatBtn}
              onClick={() => setSelectedCategoryId(item.id)}
            >
              <span>{item.label}</span>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      ))}

      <div className={styles.mobilePromoCard}>
        <div className={styles.mobilePromoTitle}>
          Upskill Today. <span style={{ color: '#D5EE69' }}>Grow Tomorrow.</span>
        </div>
        <a
          href="/#career-paths-heading"
          className={styles.mobilePromoCta}
          onClick={onCloseDrawer}
        >
          <span>Explore Learning Paths</span>
          <ArrowRight size={14} />
        </a>
      </div>
    </div>
  );
}
