import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { Quote, Sparkles } from 'lucide-react';
import { getPublicUrl } from '../../utils/platformUrls';
import '../styles/student.css';

const AuthThreeScene = lazy(() => import('./AuthThreeScene'));

const MOTIVATIONAL_QUOTES = [
  {
    text: 'Every expert started somewhere. Keep learning. Keep building. Never quit.',
    highlight: 'Keep building.',
  },
  {
    text: 'Consistency beats intensity. One focused lesson a day builds a lasting career.',
    highlight: 'One focused lesson a day',
  },
  {
    text: 'Real skills come from building projects, solving problems, and staying curious.',
    highlight: 'building projects',
  },
];

export default function AuthShell({ title, subtitle, children }) {
  const brandRef = useRef(null);
  const quoteRef = useRef(null);
  const [quoteIdx, setQuoteIdx] = useState(0);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !brandRef.current) return;

    const targets = brandRef.current.querySelectorAll('[data-auth-anim]');
    if (targets.length > 0) {
      animate(targets, {
        opacity: [0, 1],
        translateY: [18, 0],
        duration: 750,
        delay: stagger(110),
        ease: 'outCubic',
      });
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % MOTIVATIONAL_QUOTES.length);
    }, 6500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !quoteRef.current) return;
    animate(quoteRef.current, {
      opacity: [0, 1],
      translateY: [10, 0],
      duration: 550,
      ease: 'outCubic',
    });
  }, [quoteIdx]);

  const currentQuote = MOTIVATIONAL_QUOTES[quoteIdx];
  const parts = currentQuote.text.split(currentQuote.highlight);

  return (
    <div className="ld-auth-page">
      <aside className="ld-auth-brand">
        <Suspense fallback={null}>
          <AuthThreeScene />
        </Suspense>

        <div ref={brandRef} style={{ position: 'relative', zIndex: 2 }}>
          <a href={getPublicUrl('/')} style={{ display: 'inline-block', marginBottom: 42 }} data-auth-anim>
            <img
              src="/images/logold.png"
              alt="LearnDepth Academy"
              className="ld-auth-logo"
            />
          </a>

          <div className="ld-auth-brand-inner">
            <div className="ld-auth-badge" data-auth-anim>
              <Sparkles size={14} /> LEARNDEPTH STUDENT PORTAL
            </div>

            <h1 data-auth-anim>
              Your next big skill{' '}
              <span style={{ color: '#D5EE69' }}>starts here.</span>
            </h1>

            <p data-auth-anim>
              Learn technology, build real-world skills and move closer to the career you want.
            </p>

            {/* Animated Motivational Quote Card */}
            <div
              data-auth-anim
              style={{
                marginTop: 28,
                padding: '18px 20px',
                borderRadius: 14,
                background: 'rgba(0, 29, 20, 0.62)',
                border: '1px solid rgba(213, 238, 105, 0.28)',
                backdropFilter: 'blur(8px)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#D5EE69', fontSize: 11.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>
                <Quote size={14} /> Daily Learning Mindset
              </div>
              <p
                ref={quoteRef}
                style={{
                  margin: 0,
                  fontSize: 15.5,
                  lineHeight: 1.55,
                  color: '#f8fafc',
                  fontWeight: 500,
                }}
              >
                &ldquo;
                {parts.length === 2 ? (
                  <>
                    {parts[0]}
                    <span style={{ color: '#D5EE69', fontWeight: 700 }}>{currentQuote.highlight}</span>
                    {parts[1]}
                  </>
                ) : (
                  currentQuote.text
                )}
                &rdquo;
              </p>
            </div>
          </div>
        </div>

        <div className="ld-auth-brand-foot" style={{ position: 'relative', zIndex: 2 }}>
          © {new Date().getFullYear()} LearnDepth Academy. All rights reserved.
        </div>
      </aside>

      <main className="ld-auth-main">
        <div className="ld-auth-card">
          <h2>{title}</h2>
          {subtitle && <p className="ld-auth-sub">{subtitle}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}
