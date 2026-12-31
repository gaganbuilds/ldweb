import { useEffect, useState } from 'react';
import { Award, Check, Crown } from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { studentService } from '../../services/studentService';
import { getPublicUrl } from '../../utils/platformUrls';

export function StudentCertificatesPage() {
  const { user, profile } = useAuth();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentService.getCertificatesByEmail(profile?.email || user?.email).then(({ data }) => {
      setCertificates(data || []);
      setLoading(false);
    });
  }, [profile?.email, user?.email]);

  return (
    <div>
      <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>Certificates</h1>
      <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--ld-muted)' }}>
        Verified credentials earned through LearnDepth Academy programs.
      </p>

      {loading ? (
        <div className="ld-card">Loading certificates...</div>
      ) : certificates.length === 0 ? (
        <div className="ld-card ld-empty-state">
          <Award size={30} color="#046848" />
          <h4>No certificates earned yet</h4>
          <p>
            Once you complete a LearnDepth Academy course or internship program, your verified
            certificate will appear here. You can also verify an existing credential on our public
            verification portal.
          </p>
          <a href={getPublicUrl('/verify-certificate')} className="ld-secondary-btn">
            Open Certificate Verification
          </a>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          {certificates.map((cert) => (
            <div key={cert.id} className="ld-card">
              <strong style={{ display: 'block', fontSize: 16, marginBottom: 4 }}>
                {cert.course_name}
              </strong>
              <p style={{ margin: '0 0 10px', fontSize: 13, color: '#5b6b63' }}>
                Certificate ID: {cert.certificate_id}
              </p>
              <a
                href={getPublicUrl('/verify-certificate')}
                className="ld-link"
                style={{ fontSize: 13 }}
              >
                Verify Credential →
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PlansMembershipPage() {
  const tiers = [
    {
      name: 'Free Learner',
      badge: 'Current Plan',
      description: 'Access introductory courses, learning roadmaps, and community resources.',
      features: [
        'Free introductory courses',
        'Career learning roadmaps',
        'Student dashboard & profile',
      ],
    },
    {
      name: 'LearnDepth Pro',
      badge: 'Coming Soon',
      description: 'Full access to structured tracks, guided projects, and skill assessments.',
      features: [
        'All self-paced technical courses',
        'Guided real-world projects',
        'Verified course certificates',
      ],
    },
    {
      name: 'LearnDepth Pro+',
      badge: 'Coming Soon',
      description: 'Live cohort training, 1:1 mentorship, mock interviews, and placement support.',
      features: [
        'Live interactive classes',
        '1:1 mentor guidance',
        'Career & placement preparation',
      ],
    },
  ];

  return (
    <div>
      <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>Plans & Membership</h1>
      <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--ld-muted)' }}>
        Online memberships and course checkout will be enabled in Phase 5.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: 16,
        }}
      >
        {tiers.map((tier) => (
          <div key={tier.name} className="ld-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <strong style={{ fontSize: 17, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Crown size={16} color="#046848" /> {tier.name}
              </strong>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 8px',
                  borderRadius: 999,
                  background: tier.badge === 'Current Plan' ? '#e6f4ee' : '#f1f5f3',
                  color: tier.badge === 'Current Plan' ? '#046848' : '#5b6b63',
                }}
              >
                {tier.badge}
              </span>
            </div>
            <p style={{ fontSize: 13, color: '#5b6b63', margin: '0 0 14px' }}>{tier.description}</p>
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {tier.features.map((f) => (
                <li key={f} style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Check size={14} color="#046848" /> {f}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
