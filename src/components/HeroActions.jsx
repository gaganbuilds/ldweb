import styles from './Hero.module.css';
import { ArrowUpRight, Phone } from 'lucide-react';

export default function HeroActions() {
  return (
    <div className={styles.actionsContainer}>
      <a href="/programs" className={styles.primaryBtn}>
        <span>Explore Programs</span>
        <ArrowUpRight size={17} strokeWidth={2.2} className={styles.btnIcon} />
      </a>
      
      <a href="tel:+919980855683" className={styles.secondaryBtn}>
        <span>Talk to an Advisor</span>
        <Phone size={15} strokeWidth={2} className={styles.btnIcon} />
      </a>
    </div>
  );
}
