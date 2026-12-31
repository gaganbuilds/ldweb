import { useState } from 'react';
import { ArrowRight, CheckCircle2, LoaderCircle } from 'lucide-react';
import { supabase } from '../admin/services/supabase';
import { submitCentralizedEnquiry } from '../admin/services/formManagementService';
import { TRAINING_DOMAINS } from '../data/universitiesData';
import styles from '../pages/Universities.module.css';

const INITIAL_FORM = {
  institutionName: '',
  officialEmail: '',
  website: '',
  contactName: '',
  designation: '',
  phone: '',
  stateCity: '',
  studentCount: '',
  domains: [],
  requirements: ''
};

export default function UniversityPartnershipForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const toggleDomain = (domain) => {
    setForm((prev) => {
      const exists = prev.domains.includes(domain);
      const nextDomains = exists
        ? prev.domains.filter((d) => d !== domain)
        : [...prev.domains, domain];
      return { ...prev, domains: nextDomains };
    });
    if (errors.domains) {
      setErrors((prev) => ({ ...prev, domains: undefined }));
    }
  };

  const validate = () => {
    const next = {};
    if (!form.institutionName.trim()) next.institutionName = 'Institution name is required.';
    if (!form.officialEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.officialEmail.trim())) {
      next.officialEmail = 'Enter a valid official email address.';
    }
    if (!form.contactName.trim()) next.contactName = 'Contact person name is required.';
    if (!form.designation.trim()) next.designation = 'Designation / role is required.';
    if (!form.phone.trim() || !/^\+?[\d\s().-]{8,20}$/.test(form.phone.trim())) {
      next.phone = 'Enter a valid phone number.';
    }
    if (!form.stateCity.trim()) next.stateCity = 'State and city are required.';
    if (form.domains.length === 0) next.domains = 'Select at least one training domain.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'submitting') return;

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setStatus('submitting');
    setErrorMessage('');

    const formattedMessage = [
      `Institution Website: ${form.website.trim() || 'Not provided'}`,
      `State & City: ${form.stateCity.trim()}`,
      `Approx. Number of Students: ${form.studentCount.trim() || 'Not specified'}`,
      `Preferred Training Domains: ${form.domains.join(', ')}`,
      `Additional Requirements: ${form.requirements.trim() || 'None'}`
    ].join('\n');

    try {
      const { error } = await supabase.from('program_enquiries').insert([
        {
          full_name: form.contactName.trim(),
          email: form.officialEmail.trim(),
          phone: form.phone.trim(),
          qualification: form.designation.trim(),
          college: form.institutionName.trim(),
          program_id: 'university-partnership',
          program_name: 'University Partnership',
          learning_preference: 'Institutional Collaboration',
          current_status: 'University / Institution',
          enquiry_reason: 'University Partnership',
          message: formattedMessage,
          source: 'Website - Universities Page'
        }
      ]);

      if (error) throw error;

      await submitCentralizedEnquiry({
        formId: 'university_partnership',
        formCategory: 'university',
        sourcePage: 'Website - Universities Page',
        submitterName: form.contactName.trim(),
        organization: form.institutionName.trim(),
        email: form.officialEmail.trim(),
        phone: form.phone.trim(),
        payload: {
          institution_name: form.institutionName.trim(),
          contact_name: form.contactName.trim(),
          designation: form.designation.trim(),
          official_email: form.officialEmail.trim(),
          phone: form.phone.trim(),
          website: form.website.trim() || '',
          state_city: form.stateCity.trim(),
          student_count: form.studentCount.trim() || '',
          training_domains: form.domains.join(', '),
          requirements: form.requirements.trim() || '',
        },
        legacyTable: 'program_enquiries',
      });

      setStatus('success');
      setForm(INITIAL_FORM);
    } catch (err) {
      console.error('University partnership enquiry error:', err);
      setStatus('error');
      setErrorMessage('Unable to submit right now. Please try again or call +91 9980855683.');
    }
  };

  if (status === 'success') {
    return (
      <div className={styles.formSuccessBox} role="status">
        <CheckCircle2 size={38} className={styles.successIcon} />
        <h3 className={styles.successTitle}>Partnership Enquiry Received</h3>
        <p className={styles.successText}>
          Thank you for reaching out. Our university partnerships team will review your institution&apos;s details and get in touch shortly.
        </p>
        <button
          type="button"
          className={styles.resetFormBtn}
          onClick={() => setStatus('idle')}
        >
          Submit Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={styles.formCard} noValidate>
      <div className={styles.formGrid}>
        <div className={styles.fieldGroup}>
          <label htmlFor="univ-name" className={styles.fieldLabel}>
            Institution / University Name *
          </label>
          <input
            id="univ-name"
            name="institutionName"
            type="text"
            value={form.institutionName}
            onChange={handleChange}
            placeholder="e.g. ABC Institute of Technology"
            className={`${styles.fieldInput} ${errors.institutionName ? styles.fieldInputError : ''}`}
          />
          {errors.institutionName && <span className={styles.fieldError}>{errors.institutionName}</span>}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="univ-email" className={styles.fieldLabel}>
            Institution Official Email *
          </label>
          <input
            id="univ-email"
            name="officialEmail"
            type="email"
            value={form.officialEmail}
            onChange={handleChange}
            placeholder="e.g. placement@university.edu"
            className={`${styles.fieldInput} ${errors.officialEmail ? styles.fieldInputError : ''}`}
          />
          {errors.officialEmail && <span className={styles.fieldError}>{errors.officialEmail}</span>}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="univ-website" className={styles.fieldLabel}>
            Institution Website
          </label>
          <input
            id="univ-website"
            name="website"
            type="url"
            value={form.website}
            onChange={handleChange}
            placeholder="https://www.university.edu"
            className={styles.fieldInput}
          />
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="univ-contact" className={styles.fieldLabel}>
            Contact Person Name *
          </label>
          <input
            id="univ-contact"
            name="contactName"
            type="text"
            value={form.contactName}
            onChange={handleChange}
            placeholder="Full Name"
            className={`${styles.fieldInput} ${errors.contactName ? styles.fieldInputError : ''}`}
          />
          {errors.contactName && <span className={styles.fieldError}>{errors.contactName}</span>}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="univ-role" className={styles.fieldLabel}>
            Designation / Role *
          </label>
          <input
            id="univ-role"
            name="designation"
            type="text"
            value={form.designation}
            onChange={handleChange}
            placeholder="e.g. Dean / HOD / Placement Officer"
            className={`${styles.fieldInput} ${errors.designation ? styles.fieldInputError : ''}`}
          />
          {errors.designation && <span className={styles.fieldError}>{errors.designation}</span>}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="univ-phone" className={styles.fieldLabel}>
            Contact Phone Number *
          </label>
          <input
            id="univ-phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            placeholder="+91 98765 43210"
            className={`${styles.fieldInput} ${errors.phone ? styles.fieldInputError : ''}`}
          />
          {errors.phone && <span className={styles.fieldError}>{errors.phone}</span>}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="univ-location" className={styles.fieldLabel}>
            State and City *
          </label>
          <input
            id="univ-location"
            name="stateCity"
            type="text"
            value={form.stateCity}
            onChange={handleChange}
            placeholder="e.g. Mysuru, Karnataka"
            className={`${styles.fieldInput} ${errors.stateCity ? styles.fieldInputError : ''}`}
          />
          {errors.stateCity && <span className={styles.fieldError}>{errors.stateCity}</span>}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="univ-students" className={styles.fieldLabel}>
            Number of Students (approximate)
          </label>
          <input
            id="univ-students"
            name="studentCount"
            type="text"
            value={form.studentCount}
            onChange={handleChange}
            placeholder="e.g. 120"
            className={styles.fieldInput}
          />
        </div>
      </div>

      {/* Preferred Training Domains (Multi-select) */}
      <div className={styles.domainsField}>
        <span className={styles.fieldLabel}>Preferred Training Domains *</span>
        <div className={styles.domainChips}>
          {TRAINING_DOMAINS.map((domain) => {
            const selected = form.domains.includes(domain);
            return (
              <button
                key={domain}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleDomain(domain)}
                className={`${styles.domainChip} ${selected ? styles.domainChipActive : ''}`}
              >
                {domain}
              </button>
            );
          })}
        </div>
        {errors.domains && <span className={styles.fieldError}>{errors.domains}</span>}
      </div>

      {/* Additional Requirements */}
      <div className={styles.fieldGroup}>
        <label htmlFor="univ-req" className={styles.fieldLabel}>
          Additional Requirements
        </label>
        <textarea
          id="univ-req"
          name="requirements"
          rows={3}
          value={form.requirements}
          onChange={handleChange}
          placeholder="Share preferred schedule, department focus, or workshop goals..."
          className={styles.fieldTextarea}
        />
      </div>

      {status === 'error' && (
        <p className={styles.submitError} role="alert">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        className={styles.submitBtn}
        disabled={status === 'submitting'}
      >
        {status === 'submitting' ? (
          <>
            <LoaderCircle size={17} className={styles.spinner} />
            <span>Submitting...</span>
          </>
        ) : (
          <>
            <span>Request University Partnership</span>
            <ArrowRight size={17} strokeWidth={2.2} />
          </>
        )}
      </button>

      <p className={styles.formFootnote}>
        Our team will review your enquiry and get in touch.
      </p>
    </form>
  );
}
