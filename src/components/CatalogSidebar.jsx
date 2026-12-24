import { ChevronRight } from 'lucide-react';
import { CATALOG_GROUPS } from '../data/catalogData';
import styles from './CatalogMegaMenu.module.css';

export default function CatalogSidebar({ activeId, onSelect }) {
  return (
    <aside className={styles.leftPanel} aria-label="Catalog categories">
      {CATALOG_GROUPS.map((group) => {
        const GroupIcon = group.icon;
        return (
          <div key={group.id} className={styles.groupBlock}>
            <div className={styles.groupHeader}>
              <span className={styles.groupIconWrap}>
                <GroupIcon size={16} strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <div className={styles.groupTitle}>{group.title}</div>
                {group.tagline && (
                  <div className={styles.groupTagline}>{group.tagline}</div>
                )}
              </div>
            </div>

            <ul className={styles.groupItems}>
              {group.items.map((item) => {
                const ItemIcon = item.icon;
                const isActive = activeId === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`${styles.sidebarBtn} ${
                        isActive ? styles.sidebarBtnActive : ''
                      }`}
                      onMouseEnter={() => onSelect(item.id)}
                      onFocus={() => onSelect(item.id)}
                      onClick={() => onSelect(item.id)}
                      aria-current={isActive ? 'true' : undefined}
                    >
                      <span className={styles.sidebarBtnLeft}>
                        <ItemIcon
                          size={15}
                          strokeWidth={2}
                          className={styles.sidebarItemIcon}
                          aria-hidden="true"
                        />
                        <span className={styles.sidebarLabelWrap}>
                          <span className={styles.sidebarLabel}>{item.label}</span>
                          {item.subLabel && (
                            <span className={styles.sidebarSubLabel}>
                              {item.subLabel}
                            </span>
                          )}
                        </span>
                      </span>
                      <ChevronRight
                        size={14}
                        strokeWidth={2.2}
                        className={styles.sidebarChevron}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </aside>
  );
}
