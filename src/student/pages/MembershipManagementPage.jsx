import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Crown, Loader2, MessageSquare, X } from 'lucide-react';
import { useAuth } from '../../admin/hooks/useAuth';
import { ENQUIRY_STATUS_META, membershipService } from '../../services/membershipService';
import MembershipEnquiryModal from '../../components/MembershipEnquiryModal';
import { getAppUrl } from '../../utils/platformUrls';

export default function MembershipManagementPage() {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [viewingEnquiry, setViewingEnquiry] = useState(null);

  const load = async () => {
    setLoading(true);
    const [plansRes, enqRes] = await Promise.all([
      membershipService.getPublicPlans(),
      user?.id ? membershipService.getMyMembershipEnquiries() : Promise.resolve({ data: [] }),
    ]);
    setPlans(plansRes.data || []);
    setEnquiries(enqRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const openEnquiry = (planId = '') => {
    setSelectedPlanId(planId);
    setEnquiryOpen(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: '0 0 6px', fontSize: 24 }}>Plans & Membership Enquiries</h1>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--ld-muted)' }}>
            Explore available LearnDepth Academy membership plans and track your submitted enquiries.
          </p>
        </div>
        {plans.length > 0 && (
          <button
            type="button"
            className="ld-primary-btn"
            style={{ width: 'auto' }}
            onClick={() => openEnquiry('')}
          >
            <MessageSquare size={15} /> Enquire About a Plan
          </button>
        )}
      </div>

      {/* Previous Enquiries */}
      <section className="ld-card">
        <h2 style={{ margin: '0 0 14px', fontSize: 18 }}>My Membership Enquiries</h2>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <Loader2 size={20} className="admin-spinner" />
          </div>
        ) : enquiries.length === 0 ? (
          <div className="ld-empty-state">
            <MessageSquare size={26} color="#046848" />
            <h4>No membership enquiries submitted yet</h4>
            <p>
              Select any plan below and click <strong>Enquire Now</strong> to connect with our team
              for plan activation details.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {enquiries.map((enq) => {
              const st = ENQUIRY_STATUS_META[enq.status] || ENQUIRY_STATUS_META.new;
              return (
                <div
                  key={enq.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1px solid var(--ld-border)',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <code style={{ fontSize: 12, fontWeight: 700, color: '#004e35' }}>
                        {enq.enquiry_ref}
                      </code>
                      <strong style={{ fontSize: 14 }}>{enq.plan_name_snapshot}</strong>
                      <span style={{ fontSize: 12, color: '#5b6b63', textTransform: 'capitalize' }}>
                        ({enq.billing_preference})
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#5b6b63', marginTop: 3 }}>
                      Submitted {new Date(enq.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: st.bg,
                        color: st.color,
                      }}
                    >
                      {st.label}
                    </span>
                    <button
                      type="button"
                      className="ld-secondary-btn"
                      onClick={() => setViewingEnquiry(enq)}
                    >
                      Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Available Plans */}
      <section>
        <h2 style={{ margin: '0 0 14px', fontSize: 18 }}>Available Membership Plans</h2>
        {loading ? (
          <div className="ld-card" style={{ textAlign: 'center', padding: 36 }}>
            <Loader2 size={22} className="admin-spinner" />
          </div>
        ) : plans.length === 0 ? (
          <div className="ld-card ld-empty-state">
            <Crown size={28} color="#046848" />
            <h4>No membership plans published yet</h4>
            <p>Explore individual free and paid courses in our catalog.</p>
            <Link to={getAppUrl('/courses')} className="ld-primary-btn" style={{ width: 'auto', textDecoration: 'none' }}>
              Explore Courses
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 16 }}>
            {plans.map((plan) => {
              const benefits =
                Array.isArray(plan.benefits) && plan.benefits.length > 0
                  ? plan.benefits
                  : Array.isArray(plan.features)
                    ? plan.features
                    : [];
              const monthly = plan.monthly_price ?? plan.price;
              return (
                <article
                  key={plan.id}
                  className="ld-card"
                  style={{
                    border: plan.is_featured ? '2px solid #004e35' : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <strong style={{ fontSize: 17 }}>{plan.name}</strong>
                      {plan.is_featured && (
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 999, background: '#d5ee69', color: '#00291b' }}>
                          Recommended
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: 13, color: '#5b6b63', margin: '0 0 12px' }}>
                      {plan.short_description || plan.description}
                    </p>
                    <div style={{ marginBottom: 14 }}>
                      <strong style={{ fontSize: 22, color: '#004e35' }}>
                        {Number(monthly) === 0 ? 'Free' : `${plan.currency} ${monthly}`}
                      </strong>
                      {Number(monthly) > 0 && (
                        <span style={{ fontSize: 12, color: '#5b6b63' }}> / month (indicative)</span>
                      )}
                    </div>
                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 16px', display: 'flex', flexDirection: 'column', gap: 7 }}>
                      {benefits.map((b, i) => (
                        <li key={i} style={{ fontSize: 13, display: 'flex', gap: 7, alignItems: 'flex-start' }}>
                          <Check size={14} color="#046848" style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    className="ld-primary-btn"
                    onClick={() => openEnquiry(plan.id)}
                  >
                    <MessageSquare size={15} /> Enquire Now
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <MembershipEnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        plans={plans}
        initialPlanId={selectedPlanId}
        onSubmitted={() => load()}
      />

      {viewingEnquiry && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2100,
            background: 'rgba(0,41,27,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setViewingEnquiry(null);
          }}
        >
          <div className="ld-card" style={{ width: 'min(460px, 100%)', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Enquiry {viewingEnquiry.enquiry_ref}</h3>
              <button
                type="button"
                onClick={() => setViewingEnquiry(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gap: 10, fontSize: 13 }}>
              <div><strong>Plan:</strong> {viewingEnquiry.plan_name_snapshot}</div>
              <div><strong>Billing Preference:</strong> {viewingEnquiry.billing_preference}</div>
              <div><strong>Status:</strong> {(ENQUIRY_STATUS_META[viewingEnquiry.status] || {}).label || viewingEnquiry.status}</div>
              <div><strong>Submitted:</strong> {new Date(viewingEnquiry.created_at).toLocaleString()}</div>
              {viewingEnquiry.message && (
                <div><strong>Your Message:</strong> {viewingEnquiry.message}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
