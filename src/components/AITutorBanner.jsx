import { useState } from 'react';
import { Sparkles, ArrowRight, MessageSquare } from 'lucide-react';
import ProgramEnquiryModal from './ProgramEnquiryModal';
import styles from './AITutorBanner.module.css';

const EARLY_ACCESS_PROGRAMS = [
  { id: 'ai-tutor-early-access', title: 'LearnDepth AI Tutor — Free Early Access' }
];

export default function AITutorBanner() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <section className={styles.bannerSection} aria-labelledby="ai-tutor-banner-heading">
      {/* Right-side Decorative Network SVG */}
      <svg
        className={styles.networkArtwork}
        viewBox="0 0 420 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M110 0V260M215 0V260M330 0V260M0 78H420M40 198H420"
          stroke="rgba(134, 239, 172, 0.2)"
          strokeWidth="1"
        />
        <path
          d="M110 78C110 140 158 198 215 198C272 198 330 142 330 78"
          stroke="rgba(213, 238, 105, 0.3)"
          strokeWidth="1.2"
        />
        <path
          d="M215 10C258 55 292 125 365 198"
          stroke="rgba(134, 239, 172, 0.28)"
          strokeWidth="1.2"
        />
        <circle cx="215" cy="78" r="38" stroke="rgba(213, 238, 105, 0.22)" strokeWidth="1" />
        <circle cx="330" cy="198" r="56" stroke="rgba(134, 239, 172, 0.18)" strokeWidth="1" />

        {/* Sparkle & Glowing Nodes */}
        <path
          d="M110 68L113 75L120 78L113 81L110 88L107 81L100 78L107 75L110 68Z"
          fill="#D5EE69"
          className={styles.pulseNode}
        />
        <path
          d="M215 188L218 195L225 198L218 201L215 208L212 201L205 198L212 195L215 188Z"
          fill="#86EFAC"
        />
        <circle cx="330" cy="78" r="4.5" fill="#D5EE69" className={styles.pulseNodeDelay} />
        <circle cx="215" cy="78" r="3.5" fill="#FFFFFF" fillOpacity="0.8" />
        <circle cx="272" cy="198" r="3.5" fill="#D5EE69" />
        <rect x="326" y="194" width="8" height="8" rx="1.5" fill="#86EFAC" />
      </svg>

      <div className={styles.container}>
        {/* Left Side: Compact AI Tutor Chat Visual */}
        <div className={styles.visualCol} aria-hidden="true">
          <div className={styles.tutorCard}>
            <div className={styles.tutorCardHeader}>
              <span className={styles.tutorBrand}>
                <Sparkles size={13} strokeWidth={2.4} />
                <span>AI Tutor</span>
              </span>
              <span className={styles.statusDot} />
            </div>

            <div className={styles.chatStack}>
              <div className={styles.userBubble}>
                <span>Explain recursion simply?</span>
              </div>
              <div className={styles.aiBubble}>
                <MessageSquare size={11} className={styles.aiBubbleIcon} />
                <span>A function calling itself until a base case stops it.</span>
              </div>
            </div>

            <div className={styles.tutorFooterBar}>
              <span className={styles.footerTag}>Step-by-step</span>
              <span className={styles.footerTagLime}>24/7 Doubts</span>
            </div>
          </div>
        </div>

        {/* Center: Main Promotional Content & CTA */}
        <div className={styles.contentCol}>
          <p className={styles.eyebrow}>COMING SOON TO LEARNDEPTH</p>
          <h2 id="ai-tutor-banner-heading" className={styles.heading}>
            Your Personal AI Tutor Is Coming to LearnDepth!
          </h2>
          <p className={styles.description}>
            Learn smarter with an AI tutor that helps you understand concepts, clear doubts and move forward at your own pace. Get early access for FREE when we launch.
          </p>
          <button
            type="button"
            className={styles.ctaButton}
            onClick={() => setIsModalOpen(true)}
          >
            <span>Get Free Early Access</span>
            <ArrowRight size={16} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      <ProgramEnquiryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        selectedProgramId="ai-tutor-early-access"
        selectedProgramName="LearnDepth AI Tutor — Free Early Access"
        programsList={EARLY_ACCESS_PROGRAMS}
      />
    </section>
  );
}
