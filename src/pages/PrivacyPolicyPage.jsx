import LegalPageLayout from '../components/LegalPageLayout';
import styles from '../components/LegalPageLayout.module.css';

const PRIVACY_SECTIONS = [
  {
    id: 'introduction',
    title: '1. Introduction and Scope',
    searchText: 'introduction scope learndepth academy llp website student application',
    content: (
      <>
        <p>
          LearnDepth Academy LLP (&ldquo;LearnDepth Academy&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) operates the public website at{' '}
          <strong>https://learndepthacademy.com/</strong> and the student learning platform at{' '}
          <strong>https://app.learndepthacademy.com/</strong> (collectively, the &ldquo;Platform&rdquo;).
        </p>
        <p>
          This Privacy Policy explains what personal information we collect when you browse our website, submit an enquiry, register for a student account, enroll in courses, complete quizzes or projects, or receive a certificate, and how we store, use, and protect that information.
        </p>
      </>
    ),
  },
  {
    id: 'information-we-collect',
    title: '2. Information We Collect',
    searchText: 'account identity contact educational learning progress quiz project uploaded files device browser',
    content: (
      <>
        <h3>A. Account and Identity Information</h3>
        <p>
          When you create a student or administrator account using email/password or Google Sign-In, we collect your full name, email address, authentication provider details, email verification status, account role, and optional profile photo (avatar).
        </p>
        <h3>B. Contact Information</h3>
        <p>
          We collect your mobile phone number and email address when you optionally provide them in your student profile or submit public enquiry forms (such as internship applications, program enquiries, membership plan enquiries, university partnership forms, corporate training enquiries, or Hire With Us recruiter forms).
        </p>
        <h3>C. Educational and Professional Information</h3>
        <p>
          In your student profile and enquiry forms, you may provide your college or company name, learning goals, short biography, resume/job application details (for Careers), or organization details.
        </p>
        <h3>D. Learning Activity and Course Progress</h3>
        <p>
          Inside the Learning Management System (LMS), we record course enrolments, lesson completion status, overall course progress percentages, lesson bookmarks, personal lesson notes, and platform notifications.
        </p>
        <h3>E. Assessment Results and Project Submissions</h3>
        <p>
          We store quiz attempt answers, scores, pass/fail outcomes, practical exercise submissions, project submissions, evaluation feedback, rubric scores, and issued certificate records (including certificate numbers and verification status).
        </p>
        <h3>F. Uploaded Files and Learning Materials</h3>
        <p>
          When you upload a profile photo, project deliverable, or job application document, those files are stored in our cloud storage buckets and associated with your account or submission record.
        </p>
        <h3>G. Technical Information and Browser Data</h3>
        <p>
          Our hosting and authentication infrastructure processes standard technical request data (such as IP address, browser type, protocol/HTTPS status, and session timestamps) necessary to deliver pages securely and maintain login sessions.
        </p>
      </>
    ),
  },
  {
    id: 'how-we-collect',
    title: '3. How We Collect Information',
    searchText: 'collect forms registration google oauth lms progress',
    content: (
      <ul>
        <li><strong>Directly from you:</strong> when you register, update your profile, enroll in courses, save notes, submit quizzes/projects, or fill out public enquiry and career forms.</li>
        <li><strong>Via Google Sign-In:</strong> when you choose &ldquo;Continue with Google&rdquo;, Google shares your basic profile identity (name, email address, and profile picture URL) in accordance with your Google account permissions.</li>
        <li><strong>Automatically during learning:</strong> as you view lessons, complete reading/video activities, or track roadmap progress in your browser.</li>
      </ul>
    ),
  },
  {
    id: 'how-we-use',
    title: '4. How We Use Personal Information',
    searchText: 'use purpose authentication courses certificates enquiries notifications',
    content: (
      <ul>
        <li>To authenticate your account and keep you signed in across <code>learndepthacademy.com</code> and <code>app.learndepthacademy.com</code>.</li>
        <li>To deliver enrolled courses, save your lesson progress, bookmarks, notes, and quiz/exercise results.</li>
        <li>To evaluate project submissions, provide reviewer feedback, and determine certificate eligibility.</li>
        <li>To generate verifiable completion certificates and allow public verification by certificate number.</li>
        <li>To respond to program, membership, internship, university, corporate training, and recruitment enquiries.</li>
        <li>To send platform notifications and essential account emails (such as email verification and password resets).</li>
      </ul>
    ),
  },
  {
    id: 'legal-basis',
    title: '5. Legal Basis and Purposes of Processing',
    searchText: 'legal basis consent contract legitimate interest',
    content: (
      <p>
        Where applicable under law, we process your personal data based on: (a) your consent when registering an account, submitting an enquiry, or choosing optional profile fields; (b) performance of educational services you request when enrolling in courses or submitting projects; and (c) legitimate operational and security purposes, such as preventing unauthorized access, maintaining academic integrity, and verifying issued certificates.
      </p>
    ),
  },
  {
    id: 'storage-and-protection',
    title: '6. How Information Is Stored and Protected',
    searchText: 'supabase postgresql storage rls row level security https encryption',
    content: (
      <>
        <p>
          Platform data and uploaded files are stored using Supabase (managed PostgreSQL database and object storage) and served over HTTPS. Access to student records, progress, submissions, and administrative workflows is governed by Supabase Authentication and PostgreSQL Row-Level Security (RLS) policies.
        </p>
        <div className={styles.callout}>
          While we implement technical and access-control safeguards, no internet transmission or electronic storage system can be guaranteed to be 100% immune from security risks.
        </div>
      </>
    ),
  },
  {
    id: 'service-providers',
    title: '7. Supabase and Other Service Providers',
    searchText: 'supabase vercel service providers hosting',
    content: (
      <ul>
        <li><strong>Supabase:</strong> Provides user authentication, PostgreSQL database storage, Row-Level Security, and file storage for avatars, course materials, project submissions, and certificate PDFs.</li>
        <li><strong>Vercel:</strong> Hosts and serves the web application over HTTPS.</li>
        <li><strong>Email &amp; Support Channels:</strong> Enquiries and support communications may be handled via our official contact channels (<code>learndepthacademy@gmail.com</code> / WhatsApp / phone).</li>
      </ul>
    ),
  },
  {
    id: 'google-auth',
    title: '8. Google Authentication and Third-Party Services',
    searchText: 'google oauth sign in external links third party',
    content: (
      <p>
        If you sign in with Google, your authentication is processed via Google OAuth 2.0 and Supabase Auth. Your use of Google Sign-In is also subject to Google&apos;s Privacy Policy. Our website may also contain links to external sites (such as LinkedIn certificate sharing, WhatsApp, or CodeDepth); we are not responsible for the privacy practices of external websites.
      </p>
    ),
  },
  {
    id: 'cookies-and-sessions',
    title: '9. Cookies, Sessions and Similar Technologies',
    searchText: 'cookies session localstorage ld-auth-session remember me',
    content: (
      <>
        <p>
          We use essential first-party cookies and browser storage strictly to keep your authenticated session working across <code>learndepthacademy.com</code> and <code>app.learndepthacademy.com</code> and to remember your interface preferences:
        </p>
        <ul>
          <li><code>ld-auth-session</code> (and chunked cookies on <code>.learndepthacademy.com</code> with <code>SameSite=Lax</code> and <code>Secure</code>): Essential Supabase authentication session state.</li>
          <li><code>ld_remember_me</code> (localStorage): Stores your &ldquo;Remember Me&rdquo; login persistence preference (30-day session vs. browser-session cookie).</li>
          <li><code>ld-student-dark-mode</code> &amp; <code>ld_roadmap_progress_*</code> (localStorage): Stores your dashboard theme preference and local roadmap checklist progress.</li>
        </ul>
        <p>
          Based on our current codebase audit, the Platform does not embed third-party advertising networks or behavioral ad-tracking pixels. If analytics tools are enabled in the future, this Policy will be updated accordingly.
        </p>
      </>
    ),
  },
  {
    id: 'sharing-and-disclosure',
    title: '10. Information Sharing and Disclosure',
    searchText: 'sharing disclosure certificate verification admins',
    content: (
      <ul>
        <li><strong>Authorized Administrators &amp; Reviewers:</strong> LearnDepth Academy administrators can view student enrolments, project submissions, and enquiry records to operate courses, grade assignments, and respond to enquiries.</li>
        <li><strong>Public Certificate Verification:</strong> Anyone who has your unique certificate number (or verification link) can verify the certificate&apos;s validity, recipient name, course title, and issue date via <code>/verify-certificate</code>.</li>
        <li><strong>Legal Requirements:</strong> We may disclose information if required by applicable law, court order, or lawful government request.</li>
        <li><strong>No Sale of Personal Data:</strong> We do not sell your personal information to third parties.</li>
      </ul>
    ),
  },
  {
    id: 'retention-and-deletion',
    title: '11. Data Retention and Deletion',
    searchText: 'retention deletion account removal manual request',
    content: (
      <p>
        We retain your account, learning progress, and enquiry records for as long as your account remains active or as needed to provide educational services, maintain verifiable certificate records, and comply with legal obligations. Automated self-service account deletion is not currently available in the student dashboard; to request account or personal data deletion, please contact us using the details in Section 16.
      </p>
    ),
  },
  {
    id: 'user-rights',
    title: '12. User Rights and Privacy Requests',
    searchText: 'rights access correction deletion withdraw consent grievance',
    content: (
      <>
        <p>Subject to applicable law, you may:</p>
        <ul>
          <li><strong>Access &amp; Update:</strong> View and update your profile details (name, mobile number, institution/company, learning goal, bio, photo) directly in <code>/profile</code> and notification preferences in <code>/settings</code>.</li>
          <li><strong>Request Access or Correction:</strong> Email us to request a copy of personal information we hold or correction of inaccurate records that cannot be edited in your profile.</li>
          <li><strong>Request Deletion or Withdraw Consent:</strong> Request deletion of your account or withdrawal of consent for future communications by emailing us. Note that withdrawing consent or deleting an account may limit access to enrolled courses or invalidate active student portal access.</li>
          <li><strong>Raise Concerns:</strong> Contact us with any privacy complaint or data-handling question.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'india-dpdp',
    title: '13. India Privacy Compliance (DPDP Act, 2023)',
    searchText: 'india dpdp digital personal data protection act 2023 grievance officer',
    content: (
      <>
        <p>
          LearnDepth Academy LLP operates from Mysuru, Karnataka, India. We are reviewing and aligning our data practices with India&apos;s Digital Personal Data Protection Act, 2023 (&ldquo;DPDP Act&rdquo;) and its applicable rules and commencement provisions.
        </p>
        <p>
          <strong>Items Pending Confirmation / Legal Review:</strong> Formal designation and publication of a dedicated Grievance Officer (<code>[Grievance Officer Name / Designation]</code>, <code>[Privacy Contact Email]</code>) and formal retention schedules should be confirmed with qualified legal counsel.
        </p>
      </>
    ),
  },
  {
    id: 'childrens-privacy',
    title: "14. Children's Privacy and Age Requirements",
    searchText: 'children age minors parental consent',
    content: (
      <p>
        Our Platform is designed for college students, graduates, and adult learners. We do not knowingly collect personal data from children under the age required to provide valid consent under applicable law (including under 18 years of age under Indian law without verifiable parental/guardian consent, where applicable). If you believe a minor has provided personal data without appropriate consent, please contact us so we can review and remove it.
      </p>
    ),
  },
  {
    id: 'international-processing',
    title: '15. International Data Processing',
    searchText: 'international cross border supabase vercel',
    content: (
      <p>
        Because our cloud infrastructure providers (such as Supabase and Vercel) may process or store data across regions outside your state or country of residence, your information may be transferred to and processed in jurisdictions where our service providers maintain servers, subject to appropriate contractual and technical safeguards.
      </p>
    ),
  },
  {
    id: 'changes-and-contact',
    title: '16. Changes to This Policy & Contact Information',
    searchText: 'changes updates contact email phone address mysuru',
    content: (
      <>
        <p>
          We may update this Privacy Policy from time to time to reflect platform changes or legal requirements. The &ldquo;Last Updated&rdquo; date at the top of this page indicates when it was last revised.
        </p>
        <div className={styles.callout}>
          <strong>LearnDepth Academy LLP</strong><br />
          Address: #527, 8th Main Road, Mahadeshwara Badavane Layout, Metagalli, Mysuru - 570016, Karnataka, India<br />
          General &amp; Privacy Contact Email: <code>learndepthacademy@gmail.com</code> (or <code>[Dedicated Privacy Contact Email]</code>)<br />
          Phone: +91 9980855683
        </div>
      </>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      subtitle="How LearnDepth Academy collects, uses, stores, and protects personal information across learndepthacademy.com and app.learndepthacademy.com."
      badgeText="Privacy & Data Protection"
      effectiveDate="[Effective Date — Pending Final Review]"
      lastUpdated="January 1, 2027"
      seoTitle="Privacy Policy | LearnDepth Academy"
      seoDescription="Read LearnDepth Academy's Privacy Policy covering student accounts, Supabase storage, Google Sign-In, course progress, certificates, cookies, and privacy rights."
      canonicalUrl="https://learndepthacademy.com/privacy-policy"
      routePath="/privacy-policy"
      draftNotice={
        <>
          <strong>Working Draft Notice:</strong> This Privacy Policy accurately reflects LearnDepth Academy&apos;s current platform implementation and includes clearly marked placeholders (such as dedicated privacy/grievance contact details and effective date) that should be confirmed by a qualified legal professional prior to formal publication.
        </>
      }
      sections={PRIVACY_SECTIONS}
    />
  );
}
