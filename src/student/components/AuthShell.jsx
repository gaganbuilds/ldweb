import { CheckCircle2, Sparkles } from 'lucide-react';
import { getPublicUrl } from '../../utils/platformUrls';
import '../styles/student.css';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="ld-auth-page">
      <aside className="ld-auth-brand">
        <div>
          <a href={getPublicUrl('/')} style={{ display: 'inline-block', marginBottom: 42 }}>
            <img
              src="/images/logold.png"
              alt="LearnDepth Academy"
              className="ld-auth-logo"
            />
          </a>

          <div className="ld-auth-brand-inner">
            <div className="ld-auth-badge">
              <Sparkles size={14} /> LEARNDEPTH STUDENT PORTAL
            </div>
            <h1>Build industry-ready AI & tech skills in one place.</h1>
            <p>
              Sign in once to access your LearnDepth Academy dashboard, courses, learning roadmaps,
              and certificates seamlessly across both learndepthacademy.com and app.learndepthacademy.com.
            </p>
            <ul className="ld-auth-points">
              <li>
                <CheckCircle2 size={17} color="#D5EE69" />
                <span>Unified account across website and student portal</span>
              </li>
              <li>
                <CheckCircle2 size={17} color="#D5EE69" />
                <span>Track courses, learning progress & certificates</span>
              </li>
              <li>
                <CheckCircle2 size={17} color="#D5EE69" />
                <span>Structured AI, Python, Full Stack & Data paths</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="ld-auth-brand-foot">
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
