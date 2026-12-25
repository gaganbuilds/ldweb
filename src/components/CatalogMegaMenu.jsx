import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import CatalogSidebar from './CatalogSidebar';
import CatalogSubmenu from './CatalogSubmenu';
import CatalogPromotionalBanner from './CatalogPromotionalBanner';
import styles from './CatalogMegaMenu.module.css';

export default function CatalogMegaMenu({ isOpen, onClose, onMouseEnter, onMouseLeave }) {
  const [activeId, setActiveId] = useState('online-batches');
  const location = useLocation();
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleNavigate = (href, isExternal) => {
    onClose();
    if (isExternal || !href) return;

    if (href.startsWith('/#')) {
      const targetId = href.slice(2);
      if (location.pathname === '/') {
        setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
      } else {
        navigate(href);
        setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 180);
      }
    }
  };

  return (
    <div
      className={styles.megaMenuBackdrop}
      role="dialog"
      aria-label="LearnDepth Academy Catalog"
    >
      <div
        className={styles.megaMenuShell}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        <div className={styles.megaMenuGrid}>
          <CatalogSidebar activeId={activeId} onSelect={setActiveId} />
          <CatalogSubmenu activeId={activeId} onNavigate={handleNavigate} />
          <CatalogPromotionalBanner onNavigate={handleNavigate} />
        </div>
      </div>
    </div>
  );
}
