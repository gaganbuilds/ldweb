import { useEffect, useState } from 'react';
import { ArrowRight, Check, Crown, Loader2, MessageSquare, Sparkles } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SEOHead from '../components/SEOHead';
import MembershipEnquiryModal from '../components/MembershipEnquiryModal';
import { membershipService } from '../services/membershipService';
import { getAppUrl } from '../utils/platformUrls';

const FAQS = [
  {
    q: 'How do LearnDepth Academy membership plans work?',
    a: 'Browse our active membership plans, compare included benefits and course access, and submit an enquiry. Our team will contact you to explain plan details, activation, and payment arrangements.',
  },
  {
    q: 'Can I enquire about individual course purchases too?',
    a: 'Yes. You can explore individual courses in our catalog and submit a course enquiry directly from any paid course page.',
  },
  {
    q: 'Are payments processed automatically on this page?',
    a: 'No. Prices displayed here are indicative configured plan prices for enquiry purposes. Submitting an enquiry does not charge you or trigger an online payment.',
  },
  {
    q: 'What happens after I submit a membership enquiry?',
    a: 'You will receive an enquiry reference number immediately, and our team will reach out via email or phone to assist you.',
  },
];

export default function PricingPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [billingView, setBillingView] = useState('monthly'); // 'monthly' | 'yearly'
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('');

  useEffect(() => {
    membershipService.getPublicPlans().then(({ data }) => {
      setPlans(data || []);
      setLoading(false);
    });
  }, []);

  const getDisplayPrice = (plan) => {
    const val =
      billingView === 'yearly'
        ? plan.yearly_price ?? plan.price
        : plan.monthly_price ?? plan.price;
    return Number(val || 0);
  };

  const openEnquiryForPlan = (planId = '') => {
    setSelectedPlanId(planId);
    setEnquiryOpen(true);
  };

  return (
    <div style={{ background: '#ffffff', minHeight: '100vh', color: '#0f1f18' }}>
      <SEOHead
        title="Plans & Pricing | LearnDepth Academy"
        description="Explore LearnDepth Academy membership plans and submit an enquiry for activation and pricing details."
        canonicalUrl="https://www.learndepthacademy.com/pricing"
      />

      <div
        style={{
          background:
            'radial-gradient(circle at 80% 20%, rgba(213, 238, 105, 0.14), transparent 45%), linear-gradient(155deg, #004e35 0%, #00291b 100%)',
          color: '#ffffff',
          paddingBottom: 56,
        }}
      >
        <Navbar variant="home" />
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '44px 20px 0', textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 999,
              background: 'rgba(213, 238, 105, 0.16)',
              color: '#d5ee69',
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 14,
            }}
          >
            <Sparkles size={13} /> MEMBERSHIP PLANS & PRICING
          </span>
          <h1 style={{ margin: '0 0 12px', fontSize: 'clamp(28px, 4vw, 44px)', color: '#ffffff' }}>
            Plans Built for Every Learning Goal
          </h1>
          <p style={{ margin: '0 auto 22px', maxWidth: 660, fontSize: 16, color: '#cfe4da', lineHeight: 1.6 }}>
            Compare our membership options and submit an enquiry to speak with our team about plan
            activation and payment arrangements.
          </p>

          {plans.length > 0 && (
            <div
              style={{
                display: 'inline-flex',
                background: 'rgba(255,255,255,0.12)',
                padding: 4,
                borderRadius: 999,
                gap: 4,
              }}
            >
              {['monthly', 'yearly'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setBillingView(mode)}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 999,
                    border: 'none',
                    background: billingView === mode ? '#d5ee69' : 'transparent',
                    color: billingView === mode ? '#00291b' : '#ffffff',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Membership Plans */}
      <section style={{ maxWidth: 1140, margin: '0 auto', padding: '52px 20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 48 }}>
            <Loader2 size={26} className="admin-spinner" />
          </div>
        ) : plans.length === 0 ? (
          <div
            style={{
              border: '1px dashed #cbd5cf',
              borderRadius: 16,
              padding: '44px 24px',
              textAlign: 'center',
              background: '#fafcfb',
            }}
          >
            <Crown size={30} color="#046848" />
            <h3 style={{ margin: '12px 0 8px' }}>Membership Plans Coming Soon</h3>
            <p style={{ color: '#5b6b63', maxWidth: 500, margin: '0 auto 18px', fontSize: 14 }}>
              No active membership plans are currently published. Explore our free and individual
              courses in the meantime.
            </p>
            <a
              href={getAppUrl('/courses')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '11px 22px',
                borderRadius: 999,
                background: '#004e35',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: 14,
                textDecoration: 'none',
              }}
            >
              Explore Courses <ArrowRight size={15} />
            </a>
          </div>
        ) : (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
                gap: 20,
              }}
            >
              {plans.map((plan) => {
                const displayPrice = getDisplayPrice(plan);
                const benefits =
                  Array.isArray(plan.benefits) && plan.benefits.length > 0
                    ? plan.benefits
                    : Array.isArray(plan.features)
                      ? plan.features
                      : [];
                const includedCourses = (plan.plan_courses || [])
                  .map((pc) => pc.course?.title)
                  .filter(Boolean);

                return (
                  <article
                    key={plan.id}
                    style={{
                      border: plan.is_featured ? '2px solid #004e35' : '1px solid #e5e9e7',
                      borderRadius: 16,
                      padding: 26,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      background: '#ffffff',
                      boxShadow: plan.is_featured
                        ? '0 14px 30px rgba(0, 78, 53, 0.1)'
                        : '0 4px 12px rgba(0,0,0,0.03)',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <h2 style={{ margin: 0, fontSize: 20 }}>{plan.name}</h2>
                        {plan.is_featured && (
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '4px 10px',
                              borderRadius: 999,
                              background: '#d5ee69',
                              color: '#00291b',
                            }}
                          >
                            Recommended
                          </span>
                        )}
                      </div>
                      <p style={{ margin: '0 0 18px', fontSize: 14, color: '#5b6b63' }}>
                        {plan.short_description || plan.description}
                      </p>

                      <div style={{ marginBottom: 16 }}>
                        {plan.original_price && Number(plan.original_price) > displayPrice && (
                          <span style={{ textDecoration: 'line-through', color: '#9ca3af', fontSize: 14, marginRight: 8 }}>
                            {plan.currency} {plan.original_price}
                          </span>
                        )}
                        <strong style={{ fontSize: 32, color: '#004e35' }}>
                          {displayPrice === 0 ? 'Free' : `${plan.currency} ${displayPrice}`}
                        </strong>
                        {displayPrice > 0 && (
                          <span style={{ fontSize: 13, color: '#5b6b63' }}> / {billingView}</span>
                        )}
                        <div style={{ fontSize: 11, color: '#6b7b73', marginTop: 4 }}>
                          Indicative pricing · Enquire for activation details
                        </div>
                      </div>

                      <div style={{ fontSize: 12, fontWeight: 700, color: '#046848', marginBottom: 10 }}>
                        {plan.course_access_type === 'all_eligible_courses'
                          ? 'Includes all eligible courses'
                          : includedCourses.length > 0
                            ? `Includes: ${includedCourses.slice(0, 3).join(', ')}${includedCourses.length > 3 ? ` +${includedCourses.length - 3} more` : ''}`
                            : 'Includes curated plan courses'}
                      </div>

                      <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', display: 'flex', flexDirection: 'column', gap: 9 }}>
                        {benefits.map((b, i) => (
                          <li key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 14 }}>
                            <Check size={16} color="#046848" style={{ flexShrink: 0, marginTop: 2 }} />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEnquiryForPlan(plan.id)}
                      style={{
                        width: '100%',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        padding: '12px 18px',
                        borderRadius: 10,
                        border: 'none',
                        background: plan.is_featured ? '#004e35' : '#e6f4ee',
                        color: plan.is_featured ? '#ffffff' : '#004e35',
                        fontWeight: 700,
                        fontSize: 14,
                        cursor: 'pointer',
                      }}
                    >
                      <MessageSquare size={15} /> Enquire Now
                    </button>
                  </article>
                );
              })}
            </div>

            {/* Plan Comparison Table */}
            {plans.length > 1 && (
              <div style={{ marginTop: 48, overflowX: 'auto' }}>
                <h2 style={{ textAlign: 'center', margin: '0 0 20px', fontSize: 24 }}>
                  Compare Membership Plans
                </h2>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, border: '1px solid #e5e9e7' }}>
                  <thead>
                    <tr style={{ background: '#f6f8f7', borderBottom: '1px solid #e5e9e7' }}>
                      <th style={{ padding: 14, textAlign: 'left' }}>Plan Feature</th>
                      {plans.map((p) => (
                        <th key={p.id} style={{ padding: 14, textAlign: 'left' }}>{p.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #f1f5f3' }}>
                      <td style={{ padding: 14, fontWeight: 600 }}>Indicative Price ({billingView})</td>
                      {plans.map((p) => {
                        const pr = getDisplayPrice(p);
                        return (
                          <td key={p.id} style={{ padding: 14 }}>
                            {pr === 0 ? 'Free' : `${p.currency} ${pr} / ${billingView}`}
                          </td>
                        );
                      })}
                    </tr>
                    <tr style={{ borderBottom: '1px solid #f1f5f3' }}>
                      <td style={{ padding: 14, fontWeight: 600 }}>Course Access</td>
                      {plans.map((p) => (
                        <td key={p.id} style={{ padding: 14 }}>
                          {p.course_access_type === 'all_eligible_courses'
                            ? 'All Eligible Courses'
                            : 'Selected Plan Courses'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ padding: 14, fontWeight: 600 }}>Enquiry & Activation</td>
                      {plans.map((p) => (
                        <td key={p.id} style={{ padding: 14 }}>
                          <button
                            type="button"
                            onClick={() => openEnquiryForPlan(p.id)}
                            style={{ background: 'none', border: 'none', color: '#046848', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                          >
                            Enquire Now →
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {/* Individual Course Purchases */}
      <section style={{ background: '#f6f8f7', padding: '44px 20px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <h2 style={{ margin: '0 0 8px', fontSize: 22 }}>Looking for an Individual Course?</h2>
            <p style={{ margin: 0, fontSize: 14, color: '#5b6b63', maxWidth: 560 }}>
              Individual course purchases and membership options can be discussed directly with the
              LearnDepth Academy team.
            </p>
          </div>
          <a
            href={getAppUrl('/courses')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '11px 22px',
              borderRadius: 999,
              background: '#004e35',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: 14,
              textDecoration: 'none',
            }}
          >
            Browse Course Catalog <ArrowRight size={15} />
          </a>
        </div>
      </section>

      {/* FAQs */}
      <section style={{ maxWidth: 880, margin: '0 auto', padding: '48px 20px' }}>
        <h2 style={{ textAlign: 'center', margin: '0 0 28px', fontSize: 24 }}>
          Frequently Asked Questions
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {FAQS.map((item) => (
            <div key={item.q} style={{ border: '1px solid #e5e9e7', borderRadius: 12, padding: 18 }}>
              <strong style={{ display: 'block', marginBottom: 6, fontSize: 15 }}>{item.q}</strong>
              <p style={{ margin: 0, fontSize: 14, color: '#5b6b63', lineHeight: 1.55 }}>{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      <MembershipEnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        plans={plans}
        initialPlanId={selectedPlanId}
        initialBillingPreference={billingView}
      />

      <Footer />
    </div>
  );
}
