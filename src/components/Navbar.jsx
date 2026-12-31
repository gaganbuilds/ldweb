import { useState, useEffect, useRef } from 'react';
import { Menu, X, ChevronDown, Phone, LayoutDashboard, BookOpen, User, Settings, LogOut, Shield } from 'lucide-react';
import { navigation } from '../data/navigation';
import { useAuth } from '../admin/hooks/useAuth';
import { getAppUrl } from '../utils/platformUrls';
import CatalogMegaMenu from './CatalogMegaMenu';
import MobileCatalogMenu from './MobileCatalogMenu';
import styles from './Navbar.module.css';

export default function Navbar({ variant = 'default' }) {
  const isHome = variant === 'home';
  const { session, user, profile, isAdmin, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [openDropdownIndex, setOpenDropdownIndex] = useState(null);
  const headerRef = useRef(null);
  const closeTimerRef = useRef(null);

  const studentName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Account';
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || '';
  const initial = studentName.charAt(0).toUpperCase();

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
        setIsAccountOpen(false);
      }
    };
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setIsCatalogOpen(false);
        setIsAccountOpen(false);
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

          {!session ? (
            <div className={styles.authActionGroup}>
              <a href={getAppUrl('/signin')} className={styles.authSignInLink}>
                Sign In
              </a>
              <a href={getAppUrl('/signup')} className={styles.authSignUpBtn}>
                Sign Up
              </a>
            </div>
          ) : (
            <div className={styles.accountMenuWrap}>
              <button
                type="button"
                className={styles.accountTrigger}
                onClick={() => setIsAccountOpen((prev) => !prev)}
                aria-expanded={isAccountOpen}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt={studentName} className={styles.accountAvatarImg} />
                ) : (
                  <span className={styles.accountAvatarFallback}>{initial}</span>
                )}
                <span className={styles.accountName}>{studentName}</span>
                <ChevronDown size={14} />
              </button>

              {isAccountOpen && (
                <div className={styles.accountDropdown}>
                  <a href={getAppUrl('/dashboard')} className={styles.accountDropItem}>
                    <LayoutDashboard size={15} /> My Dashboard
                  </a>
                  <a href={getAppUrl('/my-learning')} className={styles.accountDropItem}>
                    <BookOpen size={15} /> My Learning
                  </a>
                  <a href={getAppUrl('/profile')} className={styles.accountDropItem}>
                    <User size={15} /> My Profile
                  </a>
                  <a href={getAppUrl('/settings')} className={styles.accountDropItem}>
                    <Settings size={15} /> Settings
                  </a>
                  {isAdmin && (
                    <a href="/admin/dashboard" className={styles.accountDropItem}>
                      <Shield size={15} /> Admin Panel
                    </a>
                  )}
                  <button
                    type="button"
                    className={`${styles.accountDropItem} ${styles.accountLogout}`}
                    onClick={async () => {
                      setIsAccountOpen(false);
                      await signOut();
                    }}
                  >
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              )}
            </div>
          )}
          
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
             {!session ? (
               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                 <a href={getAppUrl('/signin')} className={styles.primaryCtaMobile} onClick={() => setIsMobileMenuOpen(false)}>Sign In</a>
                 <a href={getAppUrl('/signup')} className={styles.primaryCtaMobile} onClick={() => setIsMobileMenuOpen(false)}>Sign Up</a>
               </div>
             ) : (
               <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
                 <a href={getAppUrl('/dashboard')} className={styles.primaryCtaMobile} onClick={() => setIsMobileMenuOpen(false)}>My Dashboard ({studentName})</a>
                 <button
                   type="button"
                   className={styles.primaryCtaMobile}
                   style={{ width: '100%', cursor: 'pointer' }}
                   onClick={async () => {
                     setIsMobileMenuOpen(false);
                     await signOut();
                   }}
                 >
                   Logout
                 </button>
               </div>
             )}
             <a href="tel:+919980855683" className={styles.primaryCtaMobile} onClick={() => setIsMobileMenuOpen(false)}>Free Consultation</a>
          </div>
        </div>
      </div>
    </header>
  );
}
