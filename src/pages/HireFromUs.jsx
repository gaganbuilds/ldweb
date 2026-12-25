import { useState } from 'react';
import { ArrowLeft, ArrowRight, BriefcaseBusiness, CheckCircle2, LoaderCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SEOHead from '../components/SEOHead';
import WhyPartnerSection from '../components/WhyPartnerSection';
import HireTalentDomains from '../components/HireTalentDomains';
import HireProcessTimeline from '../components/HireProcessTimeline';
import PartnerInstitutes from '../components/PartnerInstitutes';
import { hireFromUsService } from '../admin/services/hireFromUsService';
import './HireFromUs.css';

const selects = {
  industry: ['IT / Software', 'AI / Data Science', 'FinTech', 'EdTech', 'HealthTech', 'E-commerce', 'SaaS', 'Consulting', 'Manufacturing', 'Other'],
  number_of_openings: ['1', '2–5', '6–10', '11–25', '25+'],
  experience_required: ['Freshers', '0–1 Years', '1–2 Years', '2–3 Years', '3+ Years'],
  work_mode: ['On-site', 'Hybrid', 'Remote'],
  hiring_timeline: ['Immediately', 'Within 2 Weeks', 'Within 1 Month', '1–3 Months', 'Flexible']
};
const labels = {
  recruiter_name: 'Recruiter / Hiring Manager Name',
  work_email: 'Work Email',
  phone: 'Phone Number',
  designation: 'Designation',
  company_name: 'Company Name',
  company_website: 'Company Website',
  industry: 'Industry',
  company_location: 'Company Location',
  job_role: 'Job Role / Position',
  number_of_openings: 'Number of Openings',
  experience_required: 'Required Experience',
  required_skills: 'Required Skills',
  work_mode: 'Work Mode',
  job_location: 'Job Location',
  salary_range: 'Expected Salary Range',
  hiring_timeline: 'Expected Hiring Timeline',
  job_description: 'Job Description / Hiring Details',
  jd_url: 'JD Link (optional)'
};
const required = Object.keys(labels).filter(k => !['company_website', 'salary_range', 'jd_url'].includes(k));
const empty = Object.fromEntries(Object.keys(labels).map(k => [k, '']));
const placeholder = {
  recruiter_name: 'Enter Full Name',
  work_email: 'Work Email',
  phone: 'Mobile Number',
  designation: 'e.g. HR Manager / Founder / Talent Acquisition',
  company_website: 'https://company.com',
  company_location: 'City, State',
  job_role: 'e.g. Data Analyst',
  required_skills: 'Python, SQL, React, Machine Learning...',
  job_location: 'Job Location',
  salary_range: 'e.g. ₹3–5 LPA',
  job_description: 'Tell us about the role, responsibilities, required skills and other hiring requirements...',
  jd_url: 'https://...'
};

const STEPS = [
  {
    title: 'Basic Information',
    fields: ['recruiter_name', 'work_email', 'phone']
  },
  {
    title: 'Professional Information',
    fields: ['company_name', 'designation', 'company_website', 'industry', 'company_location']
  },
  {
    title: 'Hiring Requirements',
    fields: [
      'job_role',
      'number_of_openings',
      'experience_required',
      'work_mode',
      'required_skills',
      'job_location',
      'salary_range',
      'hiring_timeline',
      'job_description',
      'jd_url'
    ]
  }
];

export default function HireFromUs() {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle');
  const [step, setStep] = useState(0);

  const change = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const field = key => {
    const props = {
      id: key,
      name: key,
      value: form[key],
      required: required.includes(key),
      'aria-invalid': !!errors[key],
      onChange: e => {
        change(key, e.target.value);
        setErrors(old => ({ ...old, [key]: undefined }));
      }
    };
    let control;
    if (selects[key]) {
      control = (
        <select {...props}>
          <option value="">Select {labels[key].toLowerCase()}</option>
          {selects[key].map(option => (
            <option key={option}>{option}</option>
          ))}
        </select>
      );
    } else if (key === 'job_description') {
      control = <textarea {...props} rows="3" maxLength="3000" placeholder={placeholder[key]} />;
    } else {
      control = (
        <input
          {...props}
          type={
            key === 'work_email'
              ? 'email'
              : key === 'phone'
              ? 'tel'
              : ['company_website', 'jd_url'].includes(key)
              ? 'url'
              : 'text'
          }
          maxLength="300"
          placeholder={placeholder[key] || ''}
        />
      );
    }
    const isWide = key === 'job_description' || key === 'recruiter_name' || key === 'company_name' || key === 'jd_url';
    return (
      <div className={`hire-field ${isWide ? 'hire-wide' : ''}`} key={key}>
        <label htmlFor={key}>
          {labels[key]}
          {required.includes(key) && <b> *</b>}
        </label>
        {control}
        {errors[key] && <small>{errors[key]}</small>}
      </div>
    );
  };

  const validateFields = keys => {
    const next = {};
    keys.forEach(k => {
      if (required.includes(k) && !form[k].trim()) {
        next[k] = 'This field is required.';
      }
    });
    if (keys.includes('work_email') && form.work_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.work_email)) {
      next.work_email = 'Enter a valid work email address.';
    }
    if (keys.includes('phone') && form.phone && !/^\+?[\d\s().-]{8,20}$/.test(form.phone.trim())) {
      next.phone = 'Enter a valid phone number.';
    }
    for (const k of ['company_website', 'jd_url']) {
      if (keys.includes(k) && form[k] && !/^https?:\/\//i.test(form[k])) {
        next[k] = 'Enter a link starting with https://.';
      }
    }
    setErrors(prev => ({ ...prev, ...next }));
    if (Object.keys(next).length) {
      document.getElementById(Object.keys(next)[0])?.focus();
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateFields(STEPS[step].fields)) {
      setStep(prev => Math.min(STEPS.length - 1, prev + 1));
    }
  };

  const handlePrev = () => {
    setStep(prev => Math.max(0, prev - 1));
  };

  const submit = async e => {
    e.preventDefault();
    if (state === 'submitting') return;
    if (!validateFields(Object.keys(labels))) return;
    setState('submitting');
    try {
      const { error } = await hireFromUsService.createLead({ ...form, status: 'New', priority: 'Medium' });
      setState(error ? 'error' : 'success');
      if (!error) {
        setForm(empty);
        setStep(0);
      }
    } catch {
      setState('error');
    }
  };

  const currentStep = STEPS[step];
  const progressPercent = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="hire-page">
      <SEOHead
        title="Hire Trained Tech Talent | LearnDepth Academy"
        description="Hire trained and industry-ready technology talent from LearnDepth Academy. Share your hiring requirements and connect with skilled candidates across Data Science, AI, Full Stack Development and more."
        canonicalUrl="https://www.learndepthacademy.com/hire-from-us"
      />

      <div className="hire-emerald-wrapper">
        <div className="hire-grid-overlay" aria-hidden="true" />
        <Navbar variant="home" />

        <main className="hire-hero">
          <div className="hire-layout">
            <section className="hire-copy">
              <div className="hire-eyebrow">
                <BriefcaseBusiness size={16} /> HIRING PARTNERSHIPS
              </div>
              <h1>
                Build Your Team With
                <br />
                <span>Job-Ready Tech Talent</span>
              </h1>
              <p className="hire-desc">
                Connect with trained and industry-ready talent from LearnDepth across Data Science, AI, Full Stack Development, Python, Java, Web Development and other in-demand technology domains.
              </p>
              <p className="hire-note">
                Tell us your hiring requirements and our team will connect with you with relevant candidates.
              </p>
              <div className="hire-copy-cta">
                <button
                  type="button"
                  className="hire-hero-btn"
                  onClick={() => {
                    const el = document.getElementById(STEPS[step].fields[0]);
                    el?.focus();
                    document.getElementById('hire-form-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                >
                  <span>Become a Hiring Partner</span>
                  <ArrowRight size={17} />
                </button>
              </div>
              <div className="hire-stats">
                {[
                  ['ZERO', 'Recruiter Hiring Fee'],
                  ['<1 Week', 'Quick Turnaround Time'],
                  ['45+', 'Hiring Partners'],
                  ['7000+', 'Students Trained']
                ].map(([v, l]) => (
                  <div key={l}>
                    <strong>{v}</strong>
                    <span>{l}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="hire-card" id="hire-form-section">
              <header>
                <span>LEARNDEPTH HIRING PARTNERSHIPS</span>
                <h2>Tell Us Your Hiring Requirements</h2>
                <p>Share your requirements and our hiring team will get in touch with you.</p>
              </header>

              {state === 'success' ? (
                <div className="hire-success" role="status">
                  <CheckCircle2 size={36} />
                  <strong>Thank you!</strong>
                  <p>Our hiring team will contact you shortly.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setState('idle');
                      setStep(0);
                    }}
                  >
                    Submit another requirement
                  </button>
                </div>
              ) : (
                <form onSubmit={submit} noValidate>
                  <div className="hire-step-meta">
                    <div className="hire-step-row">
                      <span className="hire-step-count">
                        Step {step + 1} of {STEPS.length}
                      </span>
                      <span className="hire-step-name">{currentStep.title}</span>
                    </div>
                    <div className="hire-progress-track" aria-hidden="true">
                      <div
                        className="hire-progress-fill"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="hire-fields">{currentStep.fields.map(field)}</div>

                  {state === 'error' && (
                    <p className="hire-error" role="alert">
                      Something went wrong. Please try again.
                    </p>
                  )}

                  <div className="hire-step-actions">
                    {step > 0 && (
                      <button
                        type="button"
                        className="hire-prev-btn"
                        onClick={handlePrev}
                        disabled={state === 'submitting'}
                      >
                        <ArrowLeft size={16} />
                        <span>Previous</span>
                      </button>
                    )}

                    {step < STEPS.length - 1 ? (
                      <button
                        type="button"
                        className="hire-submit"
                        onClick={handleNext}
                      >
                        <span>Next: {STEPS[step + 1].title}</span>
                        <ArrowRight size={17} />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        className="hire-submit"
                        disabled={state === 'submitting'}
                      >
                        {state === 'submitting' ? (
                          <>
                            <LoaderCircle className="hire-spin" size={18} /> Submitting...
                          </>
                        ) : (
                          <>
                            Review &amp; Submit <ArrowRight size={18} />
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <p className="hire-privacy">
                    Your details are shared only with our hiring team.
                  </p>
                </form>
              )}
            </section>
          </div>
        </main>
      </div>

      <WhyPartnerSection />
      <PartnerInstitutes />
      <HireTalentDomains />
      <HireProcessTimeline />
      <Footer />
    </div>
  );
}
