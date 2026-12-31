import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { ArrowLeft, Award, CheckCircle2, Download, ExternalLink, Loader2, Share2, XCircle } from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { phase4Service } from '../../services/phase4Service';
import { getPublicVerificationUrl } from '../../utils/certificatePdfGenerator';
import { getAppUrl } from '../../utils/platformUrls';

export default function CertificateDetailPage() {
  const { certificateId } = useParams();
  const { user } = useAuth();
  const [cert, setCert] = useState(null);
  const [qrUrl, setQrUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const { data } = await phase4Service.getCertificateByNumber(certificateId);
      if (!active) return;
      setCert(data);
      if (data) {
        const verifyUrl = getPublicVerificationUrl(data.certificate_number);
        try {
          const qr = await QRCode.toDataURL(verifyUrl, { width: 140, margin: 1 });
          if (active) setQrUrl(qr);
        } catch {
          // Ignore QR error
        }
      }
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [certificateId]);

  if (loading) {
    return (
      <div className="ld-card" style={{ textAlign: 'center', padding: 48 }}>
        <Loader2 size={24} className="admin-spinner" />
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="ld-card ld-empty-state">
        <Award size={30} color="#046848" />
        <h4>Certificate not found</h4>
        <Link to={getAppUrl('/certificates')} className="ld-primary-btn" style={{ width: 'auto', textDecoration: 'none' }}>
          Back to Certificates
        </Link>
      </div>
    );
  }

  const verifyUrl = getPublicVerificationUrl(cert.certificate_number);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 920 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <Link to={getAppUrl('/certificates')} className="ld-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
          <ArrowLeft size={14} /> Back to Certificates
        </Link>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="ld-primary-btn"
            style={{ width: 'auto' }}
            disabled={downloading}
            onClick={async () => {
              setDownloading(true);
              await phase4Service.downloadCertificatePdf(cert, user?.id);
              setDownloading(false);
            }}
          >
            <Download size={15} /> {downloading ? 'Generating PDF...' : 'Download PDF'}
          </button>
          <a
            href={`https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(
              cert.certificate_title
            )}&organizationName=${encodeURIComponent('LearnDepth Academy')}&certId=${encodeURIComponent(
              cert.certificate_number
            )}&certUrl=${encodeURIComponent(verifyUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ld-secondary-btn"
          >
            <Share2 size={14} /> Share on LinkedIn
          </a>
          <a href={verifyUrl} target="_blank" rel="noopener noreferrer" className="ld-secondary-btn">
            <ExternalLink size={14} /> Public Verification
          </a>
        </div>
      </div>

      {/* Visual Certificate Preview */}
      <section
        style={{
          background: '#fafbf9',
          border: '6px solid #004e35',
          outline: '2px solid #d5ee69',
          outlineOffset: -10,
          borderRadius: 12,
          padding: '36px 32px',
          textAlign: 'center',
          position: 'relative',
        }}
      >
        <img src="/images/logold.png" alt="LearnDepth Academy" style={{ height: 34, marginBottom: 12 }} />
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.12em', color: '#046848', marginBottom: 6 }}>
          LEARNDEPTH ACADEMY
        </div>
        <h2 style={{ margin: '0 0 12px', fontSize: 30, fontFamily: 'Georgia, serif', color: '#0f1f18' }}>
          Certificate of Completion
        </h2>
        <p style={{ margin: '0 0 10px', fontSize: 14, color: '#5b6b63' }}>
          This certificate is proudly presented to
        </p>
        <div style={{ fontSize: 28, fontWeight: 700, color: '#004e35', fontFamily: 'Georgia, serif', marginBottom: 10 }}>
          {cert.recipient_name}
        </div>
        <p style={{ margin: '0 0 10px', fontSize: 14, color: '#4b5563' }}>
          {cert.description || 'has successfully fulfilled all curriculum and assessment requirements for'}
        </p>
        <div style={{ fontSize: 20, fontWeight: 700, color: '#0f1f18', marginBottom: 16 }}>
          {cert.certificate_title}
        </div>

        <div style={{ fontSize: 13, color: '#5b6b63', marginBottom: 24 }}>
          Completed: {cert.completion_date ? new Date(cert.completion_date).toLocaleDateString() : new Date(cert.issued_date).toLocaleDateString()} · Issued: {new Date(cert.issued_date).toLocaleDateString()}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, borderTop: '1px solid #e2e8e5', paddingTop: 18 }}>
          <div style={{ textAlign: 'left', fontSize: 12 }}>
            <strong style={{ display: 'block' }}>{cert.issuer_name || 'LearnDepth Academy'}</strong>
            <span style={{ color: '#5b6b63' }}>Authorized Signatory</span>
          </div>

          <div style={{ fontSize: 12 }}>
            <code style={{ fontWeight: 700, color: '#004e35' }}>{cert.certificate_number}</code>
            <div style={{ marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 8 }}>
              {cert.status === 'valid' ? (
                <span style={{ color: '#15803d', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <CheckCircle2 size={14} /> Verified Valid
                </span>
              ) : (
                <span style={{ color: '#b91c1c', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <XCircle size={14} /> Revoked
                </span>
              )}
            </div>
          </div>

          {qrUrl && <img src={qrUrl} alt="Verification QR" style={{ width: 78, height: 78 }} />}
        </div>
      </section>
    </div>
  );
}
