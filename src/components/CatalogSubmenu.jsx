import { ChevronRight, ArrowRight, ExternalLink } from 'lucide-react';
import { CATALOG_SUBMENUS } from '../data/catalogData';
import styles from './CatalogMegaMenu.module.css';

export default function CatalogSubmenu({ activeId, onNavigate }) {
  const submenu = CATALOG_SUBMENUS[activeId] || CATALOG_SUBMENUS['online-batches'];
  const HeaderIcon = submenu.icon;

  return (
    <div className={styles.middlePanel} key={activeId}>
      <div className={styles.middleHeader}>
        <span className={styles.middleIconBadge}>
          <HeaderIcon size={16} strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div>
          <h3 className={styles.middleTitle}>{submenu.title}</h3>
          <p className={styles.middleDesc}>{submenu.description}</p>
        </div>
      </div>

      <ul className={styles.submenuList}>
        {submenu.items.map((item) => {
          const ItemIcon = item.icon;
          return (
            <li key={item.id}>
              <a
                href={item.href}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noopener noreferrer' : undefined}
                className={styles.submenuItem}
                onClick={() => onNavigate(item.href, item.external)}
              >
                <span className={styles.submenuItemLeft}>
                  <span className={styles.submenuThumb}>
                    <ItemIcon size={16} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className={styles.submenuText}>
                    <span className={styles.submenuLabel}>{item.label}</span>
                    {item.meta && (
                      <span className={styles.submenuMeta}>{item.meta}</span>
                    )}
                  </span>
                </span>
                {item.external ? (
                  <ExternalLink size={14} className={styles.submenuArrow} aria-hidden="true" />
                ) : (
                  <ChevronRight size={15} className={styles.submenuArrow} aria-hidden="true" />
                )}
              </a>
            </li>
          );
        })}
      </ul>

      {submenu.footerCta && (
        <a
          href={submenu.footerCta.href}
          target={submenu.footerCta.external ? '_blank' : undefined}
          rel={submenu.footerCta.external ? 'noopener noreferrer' : undefined}
          className={styles.middleFooterBtn}
          onClick={() => onNavigate(submenu.footerCta.href, submenu.footerCta.external)}
        >
          <span>{submenu.footerCta.label}</span>
          <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
