export const FORM_CATEGORIES = {
  all: {
    key: 'all',
    label: 'All Submissions',
    shortLabel: 'All',
    color: '#0f172a',
    bg: '#f1f5f9',
  },
  university: {
    key: 'university',
    label: 'University Enquiries',
    shortLabel: 'University',
    color: '#047857',
    bg: '#ecfdf5',
  },
  'corporate-training': {
    key: 'corporate-training',
    label: 'Corporate Training',
    shortLabel: 'Corporate',
    color: '#0369a1',
    bg: '#e0f2fe',
  },
  'hire-with-us': {
    key: 'hire-with-us',
    label: 'Hire With Us',
    shortLabel: 'Hire With Us',
    color: '#6d28d9',
    bg: '#f3e8ff',
  },
  partnership: {
    key: 'partnership',
    label: 'Partnership Enquiries',
    shortLabel: 'Partnership',
    color: '#b45309',
    bg: '#fef3c7',
  },
  other: {
    key: 'other',
    label: 'Other Enquiries',
    shortLabel: 'Other',
    color: '#374151',
    bg: '#f3f4f6',
  },
};

export const SUBMISSION_STATUSES = [
  'New',
  'Under Review',
  'Contacted',
  'Meeting Scheduled',
  'In Discussion',
  'Proposal Sent',
  'Converted',
  'Rejected',
  'Closed',
];

export const STATUS_META = {
  New: { bg: '#dbeafe', color: '#1d4ed8', bucket: 'new' },
  'Under Review': { bg: '#fef3c7', color: '#b45309', bucket: 'pending' },
  Contacted: { bg: '#e0f2fe', color: '#0369a1', bucket: 'contacted' },
  'Meeting Scheduled': { bg: '#ede9fe', color: '#6d28d9', bucket: 'in_progress' },
  'In Discussion': { bg: '#fae8ff', color: '#a21caf', bucket: 'in_progress' },
  'Proposal Sent': { bg: '#ffedd5', color: '#c2410c', bucket: 'in_progress' },
  Converted: { bg: '#dcfce7', color: '#15803d', bucket: 'converted' },
  Rejected: { bg: '#fee2e2', color: '#b91c1c', bucket: 'closed' },
  Closed: { bg: '#f3f4f6', color: '#4b5563', bucket: 'closed' },
};

export const FORM_DEFINITIONS = {
  university_partnership: {
    id: 'university_partnership',
    name: 'University Partnership Form',
    category: 'university',
  },
  corporate_training: {
    id: 'corporate_training',
    name: 'Corporate Training Enquiry',
    category: 'corporate-training',
  },
  hire_with_us: {
    id: 'hire_with_us',
    name: 'Hire With Us Form',
    category: 'hire-with-us',
  },
  partnership_enquiry: {
    id: 'partnership_enquiry',
    name: 'Partnership Enquiry',
    category: 'partnership',
  },
  program_enquiry: {
    id: 'program_enquiry',
    name: 'Program Enquiry Modal',
    category: 'other',
  },
  internship_enquiry: {
    id: 'internship_enquiry',
    name: 'Internship Enquiry Form',
    category: 'other',
  },
};

export const FIELD_LABELS = {
  full_name: 'Full Name',
  recruiter_name: 'Recruiter Name',
  email: 'Email Address',
  work_email: 'Work Email',
  phone: 'Phone Number',
  mobile: 'Mobile Number',
  college: 'Institution / College',
  company_name: 'Company Name',
  company_website: 'Company Website',
  company_location: 'Company Location',
  designation: 'Designation',
  industry: 'Industry',
  qualification: 'Qualification',
  graduation_year: 'Graduation Year',
  current_year: 'Current Year',
  current_status: 'Current Status',
  program_id: 'Program ID',
  program_name: 'Program / Enquiry Type',
  interested_internship: 'Interested Internship',
  learning_preference: 'Learning Preference',
  preferred_batch: 'Preferred Batch',
  enquiry_reason: 'Enquiry Reason',
  job_role: 'Job Role',
  number_of_openings: 'Number of Openings',
  experience_required: 'Experience Required',
  required_skills: 'Required Skills',
  work_mode: 'Work Mode',
  job_location: 'Job Location',
  salary_range: 'Salary Range',
  hiring_timeline: 'Hiring Timeline',
  job_description: 'Job Description',
  jd_url: 'JD Document Link',
  message: 'Message / Requirements',
};

export function formatFieldLabel(key) {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  return String(key)
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getCategoryMeta(categoryKey) {
  return FORM_CATEGORIES[categoryKey] || FORM_CATEGORIES.other;
}

export function getStatusMeta(status) {
  return STATUS_META[status] || STATUS_META['Under Review'];
}
