import { useLocation, useNavigate } from 'react-router-dom';
import { Briefcase, ArrowRight } from 'lucide-react';
import styles from './ApplyInternshipsTab.module.css';

export default function ApplyInternshipsTab() {
  const location = useLocation();
  const navigate = useNavigate();

  // Hide on admin routes
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  const handleClick = (e) => {
    if (location.pathname === '/') {
      const formSection = document.getElementById('internship-form');
      if (formSection) {
        e.preventDefault();
        formSection.scrollIntoView({ behavior: 'smooth' });
        const firstInput = formSection.querySelector('form input');
        if (firstInput) {
          setTimeout(() => firstInput.focus({ preventScroll: true }), 400);
        }
      }
    } else {
      e.preventDefault();
      navigate('/#internship-form');
      setTimeout(() => {
        document.getElementById('internship-form')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  };

  return (
    <a
      href="/#internship-form"
      onClick={handleClick}
      aria-label="Apply for Internships at LearnDepth Academy"
      className={styles.internshipsTab}
    >
      <div className={styles.iconContainer}>
        <Briefcase size={22} strokeWidth={2.2} aria-hidden="true" />
      </div>
      <div className={styles.verticalText}>Apply for Internships</div>
      <ArrowRight className={styles.arrowIcon} size={18} aria-hidden="true" />
    </a>
  );
}
