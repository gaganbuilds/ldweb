import { useState, useEffect, useRef } from 'react';
import { Menu, X, ChevronDown, Phone } from 'lucide-react';
import { navigation } from '../data/navigation';
import CatalogMegaMenu from './CatalogMegaMenu';
import MobileCatalogMenu from './MobileCatalogMenu';
import styles from './Navbar.module.css';

export default function Navbar({ variant = 'default' }) {
  const isHome = variant === 'home';
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [openDropdownIndex, setOpenDropdownIndex] = useState(null);
  const headerRef = useRef(null);
  const closeTimerRef = useRef(null);

  const openCatalog = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsCatalogOpen(true);
  };

  const scheduleCloseCatalog = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setIsCatalogOpen(false);
    }, 160);
  };

  // Body scroll lock
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  // Close on Escape and outside click
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
        setIsCatalogOpen(false);
      }
    };
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setIsCatalogOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const toggleDropdown = (index) => {
    setOpenDropdownIndex(openDropdownIndex === index ? null : index);
  };

  return (
    <header
      ref={headerRef}
      className={`${styles.navbarContainer} ${isHome ? styles.homeNavbarContainer : ''}`}
    >
      <nav className={`${styles.navbar} ${isHome ? styles.homeNavbar : ''}`}>
        <div className={styles.logo}>
          <a href="/" className={isHome ? styles.homeLogoLink : undefined}>
            <img
              src="/images/logold.png"
              alt="LearnDepth Academy"
              className={styles.logoImg}
            />
          </a>
        </div>

        {/* Desktop Navigation */}
        <div className={styles.desktopNav}>
          <ul className={styles.navItems}>
            {navigation.map((nav, index) => {
              const isActive = typeof window !== 'undefined' && window.location.pathname.startsWith(nav.href) && nav.href !== '/';
              const isExactActive = typeof window !== 'undefined' && window.location.pathname === nav.href;
              const activeClass = (isActive || isExactActive) ? styles.activeLink : '';

              if (nav.type === 'catalog') {
                return (
                  <li
                    key={index}
                    className={styles.navItem}
                    onMouseEnter={openCatalog}
                    onMouseLeave={scheduleCloseCatalog}
                  >
                    <button
                      type="button"
                      className={`${styles.navButton} ${isCatalogOpen ? styles.catalogActiveBtn : ''}`}
                      onClick={() => setIsCatalogOpen((prev) => !prev)}
                      aria-expanded={isCatalogOpen}
                      aria-haspopup="dialog"
                    >
                      {nav.label}
                      <ChevronDown
                        className={`${styles.chevron} ${isCatalogOpen ? styles.chevronOpen : ''}`}
                        size={16}
                      />
                    </button>
                  </li>
                );
              }

              if (nav.items) {
                return (
                  <li key={index} className={styles.navItem}>
                    <button 
                      className={`${styles.navButton} ${activeClass}`}
                      onClick={() => toggleDropdown(index)}
                      aria-expanded={openDropdownIndex === index}
                    >
                      {nav.label}
                      <ChevronDown className={styles.chevron} size={16} />
                    </button>
                    
                    <div className={`${styles.dropdown} ${openDropdownIndex === index ? styles.dropdownOpen : ''}`}>
                      <ul className={styles.dropdownList}>
                        {nav.items.map((item, itemIndex) => (
                          <li key={itemIndex}>
                            <a href={item.href} className={styles.dropdownLink}>{item.label}</a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              }

              return (
                <li key={index} className={styles.navItem}>
                  <a 
                    href={nav.href} 
                    className={`${styles.navButton} ${activeClass}`}
                    target={nav.external ? "_blank" : undefined}
                    rel={nav.external ? "noopener noreferrer" : undefined}
                  >
                    {nav.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        <div className={styles.navActions}>
          <a href="tel:+919980855683" className={`${styles.primaryCta} ${isHome ? styles.homePrimaryCta : ''}`}>
            {isHome && <Phone size={15} strokeWidth={2.2} aria-hidden="true" />}
            <span>Free Consultation</span>
          </a>
          
          <button 
            className={styles.mobileMenuBtn}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle mobile menu"
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      <CatalogMegaMenu
        isOpen={isCatalogOpen}
        onClose={() => setIsCatalogOpen(false)}
        onMouseEnter={openCatalog}
        onMouseLeave={scheduleCloseCatalog}
      />

      {/* Mobile Menu */}
      <div className={`${styles.mobileMenuOverlay} ${isMobileMenuOpen ? styles.mobileMenuOpen : ''}`} onClick={(e) => {
        if (e.target === e.currentTarget) setIsMobileMenuOpen(false);
      }}>
        <div className={`${styles.mobileMenuPanel} ${isHome ? styles.homeMobileMenuPanel : ''}`}>
          <div className={styles.mobileNavHeader}>
            <img
              src="/images/logold.png"
              alt="LearnDepth Academy"
              className={styles.mobileLogoImg}
            />
            <button className={styles.mobileCloseBtn} onClick={() => setIsMobileMenuOpen(false)}>
              <X size={24} />
            </button>
          </div>
          
          <ul className={styles.mobileNavItems}>
            {navigation.map((nav, index) => {
              const isActive = typeof window !== 'undefined' && window.location.pathname.startsWith(nav.href) && nav.href !== '/';
              const isExactActive = typeof window !== 'undefined' && window.location.pathname === nav.href;
              const activeClass = (isActive || isExactActive) ? styles.activeMobileLink : '';

              if (nav.type === 'catalog') {
                return (
                  <li key={index} className={styles.mobileNavItem}>
                    <button
                      type="button"
                      className={`${styles.mobileNavButton} ${openDropdownIndex === index ? styles.activeMobileLink : ''}`}
                      onClick={() => toggleDropdown(index)}
                      aria-expanded={openDropdownIndex === index}
                    >
                      {nav.label}
                      <ChevronDown
                        className={`${styles.mobileChevron} ${openDropdownIndex === index ? styles.rotateChevron : ''}`}
                        size={20}
                      />
                    </button>
                    {openDropdownIndex === index && (
                      <MobileCatalogMenu onCloseDrawer={() => setIsMobileMenuOpen(false)} />
                    )}
                  </li>
                );
              }

              if (nav.items) {
                return (
                  <li key={index} className={styles.mobileNavItem}>
                    <button 
                      className={`${styles.mobileNavButton} ${activeClass}`}
                      onClick={() => toggleDropdown(index)}
                    >
                      {nav.label}
                      <ChevronDown 
                        className={`${styles.mobileChevron} ${openDropdownIndex === index ? styles.rotateChevron : ''}`} 
                        size={20} 
                      />
                    </button>
                    <div className={`${styles.mobileDropdown} ${openDropdownIndex === index ? styles.mobileDropdownOpen : ''}`}>
                      <ul className={styles.mobileDropdownList}>
                        {nav.items.map((item, itemIndex) => (
                          <li key={itemIndex}>
                            <a 
                              href={item.href} 
                              className={styles.mobileDropdownLink}
                              onClick={() => setIsMobileMenuOpen(false)}
                            >
                              {item.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              }

              return (
                <li key={index} className={styles.mobileNavItem}>
                  <a 
                    href={nav.href}
                    className={`${styles.mobileNavButton} ${activeClass}`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    target={nav.external ? "_blank" : undefined}
                    rel={nav.external ? "noopener noreferrer" : undefined}
                  >
                    {nav.label}
                  </a>
                </li>
              );
            })}
          </ul>
          <div className={styles.mobileNavFooter}>
             <a href="tel:+919980855683" className={styles.primaryCtaMobile} onClick={() => setIsMobileMenuOpen(false)}>Free Consultation</a>
          </div>
        </div>
      </div>
    </header>
  );
}
