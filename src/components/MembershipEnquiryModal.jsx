import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Send, X } from 'lucide-react';
import { useAuth } from '../admin/hooks/useAuth';
import { membershipService } from '../services/membershipService';

export default function MembershipEnquiryModal({
  isOpen,
  onClose,
  plans = [],
  initialPlanId = '',
  initialBillingPreference = 'monthly',
  onSubmitted,
}) {
  const { user, profile } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [planId, setPlanId] = useState(initialPlanId || '');
  const [billingPreference, setBillingPreference] = useState(initialBillingPreference);
  const [collegeOrCompany, setCollegeOrCompany] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setConfirmation(null);
      setError('');
      setPlanId(initialPlanId || plans[0]?.id || '');
      setBillingPreference(initialBillingPreference || 'monthly');
      if (user || profile) {
        setFullName((prev) => prev || profile?.full_name || user?.user_metadata?.full_name || '');
        setEmail((prev) => prev || profile?.email || user?.email || '');
        setPhone((prev) => prev || profile?.phone || '');
        setCollegeOrCompany((prev) => prev || profile?.college_or_company || '');
      }
    }
  }, [isOpen, initialPlanId, initialBillingPreference, plans, user, profile]);

  if (!isOpen) return null;

  const selectedPlan = plans.find((p) => p.id === planId) || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!phone.trim() || phone.replace(/\D/g, '').length < 8) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (!planId) {
      setError('Please select a membership plan.');
      return;
    }

    setSubmitting(true);
    const { data, error: subErr } = await membershipService.submitMembershipEnquiry({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      planId,
      billingPreference,
      collegeOrCompany: collegeOrCompany.trim(),
      message: message.trim(),
    });
    setSubmitting(false);

    if (subErr) {
      setError(subErr.message || 'Could not submit your enquiry. Please try again.');
      return;
    }

    setConfirmation(data);
    if (onSubmitted) onSubmitted(data);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2100,
        background: 'rgba(0, 41, 27, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        style={{
          width: 'min(520px, 100%)',
          maxHeight: '92vh',
          overflowY: 'auto',
          background: '#ffffff',
          borderRadius: 16,
          padding: 26,
          boxShadow: '0 24px 48px rgba(0,0,0,0.22)',
          fontFamily: 'Inter, system-ui, sans-serif',
          color: '#0f1f18',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
          <div>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#046848', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              Membership Enquiry
            </span>
            <h2 style={{ margin: '4px 0 4px', fontSize: 21 }}>
              {selectedPlan ? `Enquire About ${selectedPlan.name}` : 'Enquire About Membership Plans'}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#5b6b63' }}>
              Share your details and our team will reach out to help you with plan activation and payment options.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#5b6b63' }}
          >
            <X size={20} />
          </button>
        </div>

        {confirmation ? (
          <div style={{ textAlign: 'center', padding: '18px 8px' }}>
            <CheckCircle2 size={42} color="#046848" style={{ marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 19 }}>
              {confirmation.duplicate ? 'Enquiry Already Received' : 'Enquiry Submitted!'}
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: 14, color: '#5b6b63' }}>
              {confirmation.duplicate
                ? 'We recently received your enquiry for this plan. Here is your existing reference:'
                : 'Thank you for your interest. Our admissions & membership team will contact you shortly.'}
            </p>
            <div
              style={{
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: 10,
                padding: '12px 16px',
                marginBottom: 18,
                fontSize: 13,
              }}
            >
              <div>
                Reference: <strong style={{ color: '#004e35' }}>{confirmation.enquiry_ref}</strong>
              </div>
              <div style={{ marginTop: 4, color: '#374151' }}>
                Plan: <strong>{confirmation.plan_name_snapshot}</strong> ({confirmation.billing_preference})
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '10px 24px',
                borderRadius: 9,
                border: 'none',
                background: '#004e35',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {error && (
              <div style={{ padding: '10px 12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: 13 }}>
                {error}
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Full Name *</label>
              <input
                className="ld-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Email Address *</label>
                <input
                  type="email"
                  className="ld-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Phone Number *</label>
                <input
                  type="tel"
                  className="ld-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Selected Plan *</label>
                <select
                  className="ld-input"
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  required
                >
                  <option value="">Select a plan...</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Billing Preference</label>
                <select
                  className="ld-input"
                  value={billingPreference}
                  onChange={(e) => setBillingPreference(e.target.value)}
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                College or Company <span style={{ fontWeight: 400, color: '#6b7b73' }}>(optional)</span>
              </label>
              <input
                className="ld-input"
                value={collegeOrCompany}
                onChange={(e) => setCollegeOrCompany(e.target.value)}
                placeholder="e.g., VTU / Software Engineer"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Additional Message <span style={{ fontWeight: 400, color: '#6b7b73' }}>(optional)</span>
              </label>
              <textarea
                rows={3}
                className="ld-input"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your learning goals or questions..."
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: 4,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '11px 18px',
                borderRadius: 10,
                border: 'none',
                background: '#004e35',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              {submitting ? <Loader2 size={16} /> : <Send size={15} />}
              <span>{submitting ? 'Submitting Enquiry...' : 'Submit Enquiry'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
