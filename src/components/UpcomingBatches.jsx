import { useState } from 'react';
import { Calendar, Monitor, User, Users, ArrowRight } from 'lucide-react';
import ProgramEnquiryModal from './ProgramEnquiryModal';
import styles from './UpcomingBatches.module.css';

export const UPCOMING_BATCHES = [
  {
    id: 'python-programming',
    title: 'Python Programming',
    mode: 'ONLINE',
    modeLabel: 'Online Training',
    startDate: '10 January 2026',
    instructor: 'Mr. Gagan K M',
    seatsFilled: 30,
    totalSeats: 45,
    price: '₹2,500'
  },
  {
    id: 'job-ready-machine-learning',
    title: 'Job Ready Machine Learning',
    mode: 'ONLINE',
    modeLabel: 'Online Training',
    startDate: '10 January 2026',
    instructor: 'Mr. Gagan K M',
    seatsFilled: 22,
    totalSeats: 45,
    price: '₹2,500'
  },
  {
    id: 'ai-automation',
    title: 'AI Automation',
    mode: 'ONLINE',
    modeLabel: 'Online Training',
    startDate: '10 January 2026',
    instructor: 'Mr. Gagan K M',
    seatsFilled: 21,
    totalSeats: 45,
    price: '₹2,500'
  }
];

const PROGRAMS_LIST = UPCOMING_BATCHES.map(({ id, title }) => ({ id, title }));

export default function UpcomingBatches() {
  const [selectedBatch, setSelectedBatch] = useState(null);

  return (
    <section className={styles.section} aria-labelledby="upcoming-batches-heading">
      <div className={styles.container}>
        <header className={styles.header}>
          <h2 id="upcoming-batches-heading" className={styles.heading}>
            Upcoming Batches
          </h2>
          <p className={styles.subtitle}>
            Choose your learning path. Build practical skills with expert guidance and live online training.
          </p>
        </header>

        <div className={styles.cardsGrid}>
          {UPCOMING_BATCHES.map((batch) => {
            const fillPercent = ((batch.seatsFilled / batch.totalSeats) * 100).toFixed(1);

            return (
              <article key={batch.id} className={styles.card}>
                {/* Top: Title & Mode Badge */}
                <div className={styles.cardTop}>
                  <h3 className={styles.cardTitle}>{batch.title}</h3>
                  <span className={styles.modeBadge}>{batch.mode}</span>
                </div>

                {/* Middle: Metadata Rows */}
                <ul className={styles.metaList}>
                  <li className={styles.metaItem}>
                    <Calendar size={15} strokeWidth={2} className={styles.metaIcon} aria-hidden="true" />
                    <span>Starts {batch.startDate}</span>
                  </li>
                  <li className={styles.metaItem}>
                    <Monitor size={15} strokeWidth={2} className={styles.metaIcon} aria-hidden="true" />
                    <span>{batch.modeLabel}</span>
                  </li>
                  <li className={styles.metaItem}>
                    <User size={15} strokeWidth={2} className={styles.metaIcon} aria-hidden="true" />
                    <span>{batch.instructor}</span>
                  </li>
                  <li className={styles.metaItem}>
                    <Users size={15} strokeWidth={2} className={styles.metaIcon} aria-hidden="true" />
                    <span>{batch.seatsFilled} / {batch.totalSeats} Seats Filled</span>
                  </li>
                </ul>

                {/* Bottom: Divider, Seat Progress, Price & CTA */}
                <div className={styles.cardBottom}>
                  <div className={styles.divider} aria-hidden="true" />

                  <div className={styles.progressSection}>
                    <div className={styles.progressLabels}>
                      <span className={styles.seatsText}>
                        {batch.seatsFilled} / {batch.totalSeats} Seats Filled
                      </span>
                      <span className={styles.percentText}>{fillPercent}%</span>
                    </div>
                    <div
                      className={styles.progressTrack}
                      role="progressbar"
                      aria-valuenow={batch.seatsFilled}
                      aria-valuemin={0}
                      aria-valuemax={batch.totalSeats}
                      aria-label={`${batch.title} seat availability`}
                    >
                      <div
                        className={styles.progressFill}
                        style={{ width: `${fillPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className={styles.actionRow}>
                    <span className={styles.price}>{batch.price}</span>
                    <button
                      type="button"
                      className={styles.enrollBtn}
                      onClick={() => setSelectedBatch(batch)}
                    >
                      <span>Enroll Now</span>
                      <ArrowRight size={15} strokeWidth={2.2} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <ProgramEnquiryModal
        isOpen={Boolean(selectedBatch)}
        onClose={() => setSelectedBatch(null)}
        selectedProgramId={selectedBatch?.id || ''}
        selectedProgramName={selectedBatch?.title || ''}
        programsList={PROGRAMS_LIST}
      />
    </section>
  );
}
