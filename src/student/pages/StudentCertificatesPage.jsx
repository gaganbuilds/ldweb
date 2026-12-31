import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Check,
  Download,
  ExternalLink,
  Loader2,
  Share2,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { phase4Service } from '../../services/phase4Service';
import { courseMarketplaceService } from '../../services/courseMarketplaceService';
import { getPublicVerificationUrl } from '../../utils/certificatePdfGenerator';
import { getAppUrl } from '../../utils/platformUrls';

export default function StudentCertificatesPage() {
  const { user } = useAuth();
  const [certificates, setCertificates] = useState([]);
  const [eligibleCourses, setEligibleCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    const [certRes, enrollRes] = await Promise.all([
      phase4Service.getStudentCertificates(user.id),
      courseMarketplaceService.getMyLearningEnrollments(user.id),
    ]);
    const issued = certRes.data || [];
    const issuedCourseIds = new Set(
      issued.filter((c) => c.status === 'valid' && c.course_id).map((c) => c.course_id)
    );
    const claimable = (enrollRes.data || []).filter(
      (e) => e.certificate_eligible && e.course_id && !issuedCourseIds.has(e.course_id)
    );

    setCertificates(issued);
    setEligibleCourses(claimable);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const handleClaim = async (courseId) => {
    setClaimingId(courseId);
    setError('');
    const { error: issueErr } = await phase4Service.issueCourseCertificate(courseId);
    setClaimingId(null);
    if (issueErr) {
      setError(issueErr.message || 'Could not issue certificate.');
      return;
    }
    await load();
  };

  const handleDownload = async (cert) => {
    setDownloadingId(cert.id);
    await phase4Service.downloadCertificatePdf(cert, user?.id);
    setDownloadingId(null);
  };

  const handleCopyVerifyLink = (cert) => {
    const url = getPublicVerificationUrl(cert.certificate_number);
    navigator.clipboard.writeText(url);
    setCopiedId(cert.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleShareLinkedIn = (cert) => {
    const verifyUrl = getPublicVerificationUrl(cert.certificate_number);
    const linkedInUrl = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(
      cert.certificate_title
    )}&organizationName=${encodeURIComponent(
      'LearnDepth Academy'
    )}&certId=${encodeURIComponent(cert.certificate_number)}&certUrl=${encodeURIComponent(
      verifyUrl
    )}`;
    window.open(linkedInUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>Certificates</h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--ld-muted)' }}>
          Download official PDFs, share achievements on LinkedIn, and verify credentials.
        </p>
      </div>

      {error && <div className="ld-alert error">{error}</div>}

      {/* Claimable Eligible Courses */}
      {eligibleCourses.length > 0 && (
        <section className="ld-card" style={{ background: '#f0fdf4', borderColor: '#bbf7d0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Sparkles size={18} color="#046848" />
            <h3 style={{ margin: 0, fontSize: 16 }}>Eligible for Certificate Issuance</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {eligibleCourses.map((ec) => {
              const requiresApproval = ec.course?.certificate_rules?.auto_issue === false;
              return (
                <div
                  key={ec.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#ffffff',
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1px solid #d1fae5',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong style={{ display: 'block', fontSize: 14 }}>{ec.course_title}</strong>
                    <span style={{ fontSize: 12, color: '#046848' }}>
                      {requiresApproval
                        ? 'All requirements met — awaiting administrator approval for issuance'
                        : 'All required lessons, quizzes & project criteria completed'}
                    </span>
                  </div>
                  {requiresApproval ? (
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: '6px 12px',
                        borderRadius: 999,
                        background: '#fef3c7',
                        color: '#92400e',
                      }}
                    >
                      Pending Admin Approval
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="ld-primary-btn"
                      style={{ width: 'auto' }}
                      disabled={claimingId === ec.course_id}
                      onClick={() => handleClaim(ec.course_id)}
                    >
                      {claimingId === ec.course_id ? (
                        <>
                          <Loader2 size={15} /> Generating...
                        </>
                      ) : (
                        <>
                          <Award size={15} /> Claim Certificate
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Earned Certificates */}
      {loading ? (
        <div className="ld-card" style={{ textAlign: 'center', padding: 36 }}>
          <Loader2 size={22} className="admin-spinner" />
        </div>
      ) : certificates.length === 0 ? (
        <div className="ld-card ld-empty-state">
          <Award size={32} color="#046848" />
          <h4>No certificates earned yet</h4>
          <p>
            Complete all required lessons, pass assessments, and get required projects approved to
            unlock your verified LearnDepth Academy certificate.
          </p>
          <Link
            to={getAppUrl('/my-learning')}
            className="ld-primary-btn"
            style={{ width: 'auto', textDecoration: 'none' }}
          >
            Go to My Learning <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
            gap: 16,
          }}
        >
          {certificates.map((cert) => (
            <article key={cert.id} className="ld-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: 999,
                    background: cert.status === 'valid' ? '#dcfce7' : '#fee2e2',
                    color: cert.status === 'valid' ? '#15803d' : '#b91c1c',
                    textTransform: 'uppercase',
                  }}
                >
                  {cert.status}
                </span>
                <code style={{ fontSize: 11, color: '#5b6b63' }}>{cert.certificate_number}</code>
              </div>

              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: 17 }}>{cert.certificate_title}</h3>
                <span style={{ fontSize: 12, color: '#5b6b63' }}>
                  Issued {new Date(cert.issued_date).toLocaleDateString()}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto', paddingTop: 10, borderTop: '1px solid #f1f5f3' }}>
                <Link
                  to={getAppUrl(`/certificates/${cert.certificate_number}`)}
                  className="ld-secondary-btn"
                >
                  View
                </Link>
                <button
                  type="button"
                  className="ld-primary-btn"
                  style={{ width: 'auto', padding: '8px 14px', fontSize: 13 }}
                  disabled={downloadingId === cert.id}
                  onClick={() => handleDownload(cert)}
                >
                  {downloadingId === cert.id ? <Loader2 size={14} /> : <Download size={14} />}
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  className="ld-secondary-btn"
                  onClick={() => handleShareLinkedIn(cert)}
                  title="Add to LinkedIn Profile"
                >
                  <Share2 size={14} /> LinkedIn
                </button>
                <button
                  type="button"
                  className="ld-secondary-btn"
                  onClick={() => handleCopyVerifyLink(cert)}
                  title="Copy Public Verification Link"
                >
                  {copiedId === cert.id ? <Check size={14} color="#15803d" /> : <ExternalLink size={14} />}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
