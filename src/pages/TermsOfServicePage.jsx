import LegalPageLayout from '../components/LegalPageLayout';
import styles from '../components/LegalPageLayout.module.css';

const TERMS_SECTIONS = [
  {
    id: 'acceptance',
    title: '1. Introduction and Acceptance of Terms',
    searchText: 'acceptance terms agreement learndepth academy',
    content: (
      <p>
        These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of the LearnDepth Academy website (<code>https://learndepthacademy.com/</code>) and student learning application (<code>https://app.learndepthacademy.com/</code>) operated by LearnDepth Academy LLP. By creating an account, enrolling in a course, or using the Platform, you agree to be bound by these Terms.
      </p>
    ),
  },
  {
    id: 'about-learndepth',
    title: '2. About LearnDepth Academy',
    searchText: 'about learndepth academy llp mysuru karnataka india',
    content: (
      <p>
        LearnDepth Academy LLP is an education technology organization based in Mysuru, Karnataka, India (&ldquo;Building an Employable India&rdquo;), providing technology courses, learning roadmaps, practical exercises, projects, internship programs, campus upskilling, and corporate training enquiries.
      </p>
    ),
  },
  {
    id: 'eligibility',
    title: '3. Eligibility and Account Registration',
    searchText: 'eligibility registration account accurate information',
    content: (
      <p>
        To access the student dashboard, courses, quizzes, projects, and certificates, you must register an account using accurate and truthful information. If you are under the age of majority in your jurisdiction, you may register only with the involvement and consent of a parent or legal guardian, where permitted by applicable law.
      </p>
    ),
  },
  {
    id: 'account-security',
    title: '4. Account Security and Responsibilities',
    searchText: 'account security password no sharing unauthorized access',
    content: (
      <p>
        You are responsible for safeguarding your login credentials and for all activity under your account. You must not share your account, transfer your login session to another person, or allow third parties to complete lessons, assessments, or projects on your behalf. Notify us immediately if you suspect unauthorized access.
      </p>
    ),
  },
  {
    id: 'student-responsibilities',
    title: '5. Student Responsibilities',
    searchText: 'student responsibilities respectful conduct accurate profile',
    content: (
      <ul>
        <li>Maintain accurate profile details (especially your full name, which appears on issued completion certificates).</li>
        <li>Complete coursework, quizzes, and projects honestly and independently.</li>
        <li>Follow all course rules, prerequisites, and submission instructions configured by instructors or administrators.</li>
      </ul>
    ),
  },
  {
    id: 'course-access',
    title: '6. Course Access and Enrolment',
    searchText: 'course access enrolment open invite approval',
    content: (
      <p>
        Course enrolment is subject to each course&apos;s published access configuration (such as open free enrolment, prerequisites, cohort schedules, or enquiry-based admission). Enrolment grants you a limited, non-exclusive, non-transferable, revocable license to access the course content for your personal educational use.
      </p>
    ),
  },
  {
    id: 'intellectual-property',
    title: '7. Learning Materials and Intellectual Property',
    searchText: 'intellectual property copyright ownership platform content license',
    content: (
      <>
        <p>
          All original Platform content—including course curricula, written lessons, code examples, videos, graphics, quizzes, practical exercises, project briefs, and branding—is owned by or licensed to LearnDepth Academy LLP and protected by applicable intellectual property laws.
        </p>
        <p>
          You may not copy, redistribute, resell, publish, scrape, or commercially exploit Platform learning materials without our prior written permission.
        </p>
      </>
    ),
  },
  {
    id: 'acceptable-use',
    title: '8. Acceptable Use and Prohibited Activities',
    searchText: 'acceptable use prohibited activities scraping abuse rls',
    content: (
      <ul>
        <li>Do not attempt to bypass authentication, Row-Level Security, progression rules, or certificate eligibility checks.</li>
        <li>Do not upload malware, spam, offensive content, or infringing third-party materials in project submissions or profile fields.</li>
        <li>Do not automate bulk scraping, reverse-engineer platform APIs, or disrupt service availability for other learners.</li>
      </ul>
    ),
  },
  {
    id: 'assessments',
    title: '9. Assessments, Quizzes and Practical Exercises',
    searchText: 'assessments quizzes practical exercises passing score attempts',
    content: (
      <p>
        Courses may include graded quizzes, minimum passing score thresholds, attempt limits, and practical exercises. Assessment outcomes and completion eligibility are verified server-side. Manipulating client-side state or attempting to falsify completion records is prohibited.
      </p>
    ),
  },
  {
    id: 'projects-submissions',
    title: '10. Projects, Assignments and Submissions',
    searchText: 'projects assignments submissions ownership evaluation license',
    content: (
      <>
        <p>
          You must submit your own original work for all practical projects and assignments and must not plagiarize code, reports, or deliverables from other learners or unauthorized sources.
        </p>
        <div className={styles.callout}>
          <strong>Student Submission Ownership:</strong> You retain ownership of the original code, documents, and work you create and submit. By submitting a project, you grant LearnDepth Academy a limited, non-exclusive license to store, display to authorized reviewers, evaluate, grade, and provide feedback on your submission.
        </div>
      </>
    ),
  },
  {
    id: 'certificates',
    title: '11. Certificates and Verification',
    searchText: 'certificates eligibility issuance revocation verification',
    content: (
      <>
        <ul>
          <li><strong>Eligibility:</strong> Course completion and certificate eligibility depend strictly on satisfying all published course requirements (such as required lessons, minimum progress, quiz passing thresholds, practical exercises, and project approvals, where configured).</li>
          <li><strong>Issuance Modes:</strong> Depending on the course, certificates may be claimed automatically upon server-verified eligibility or issued after administrator approval.</li>
          <li><strong>Revocation:</strong> LearnDepth Academy reserves the right to revoke any certificate (marking it revoked in our public verification registry) in cases of fraud, plagiarism, account sharing, or material misrepresentation, subject to applicable review procedures.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'course-changes',
    title: '12. Course Availability and Content Changes',
    searchText: 'course availability updates changes archive',
    content: (
      <p>
        We continuously improve our curriculum and may update, revise, unpublish, or archive courses, modules, lessons, or platform features at any time. Previously issued valid certificates remain verifiable unless revoked for cause.
      </p>
    ),
  },
  {
    id: 'free-and-future-paid',
    title: '13. Free Courses and Future Paid Services',
    searchText: 'free courses paid services no automated payment gateway',
    content: (
      <p>
        Many courses and learning roadmaps on LearnDepth Academy are currently offered free of charge. Automated online checkout, recurring subscription billing, and automated renewal payments are not currently active on the Platform. If paid checkout or subscription services are introduced in the future, clear pricing, payment, and refund terms will be published before you incur any charge.
      </p>
    ),
  },
  {
    id: 'membership-enquiries',
    title: '14. Membership Plans and Plan Enquiries',
    searchText: 'membership plans enquiries manual activation',
    content: (
      <p>
        Membership plans displayed on the Platform currently operate via an enquiry workflow. Submitting a membership plan enquiry expresses interest and allows our team to contact you with details; submitting an enquiry does not create an automated payment obligation or automatic subscription renewal.
      </p>
    ),
  },
  {
    id: 'third-party-links',
    title: '15. Third-Party Services and External Links',
    searchText: 'third party google linkedin codedepth external links',
    content: (
      <p>
        The Platform integrates with third-party services such as Google Sign-In and may link to external resources (such as LinkedIn, WhatsApp, or CodeDepth). We do not control and are not responsible for third-party websites, services, or their terms and policies.
      </p>
    ),
  },
  {
    id: 'platform-availability',
    title: '16. Platform Availability and Technical Interruptions',
    searchText: 'availability downtime maintenance interruptions',
    content: (
      <p>
        We strive to keep the Platform reliable, but temporary interruptions, maintenance windows, or third-party cloud outages may occur. We do not guarantee uninterrupted or error-free availability at all times.
      </p>
    ),
  },
  {
    id: 'academic-integrity',
    title: '17. Academic Integrity and Misuse',
    searchText: 'academic integrity plagiarism cheating misrepresentation',
    content: (
      <p>
        Plagiarism, falsifying project deliverables, sharing quiz answers, misrepresenting identity, or misusing LearnDepth Academy certificates (including altering PDFs or claiming unearned credentials) violates these Terms and may result in submission rejection, certificate revocation, or account suspension.
      </p>
    ),
  },
  {
    id: 'suspension-termination',
    title: '18. Suspension and Termination of Accounts',
    searchText: 'suspension termination inactive account',
    content: (
      <p>
        We may suspend or deactivate accounts that violate these Terms, compromise platform security, or engage in academic dishonesty. You may also stop using the Platform or request account closure by contacting us.
      </p>
    ),
  },
  {
    id: 'disclaimer',
    title: '19. Disclaimer of Warranties',
    searchText: 'disclaimer warranties as is job placement no guarantee',
    content: (
      <p>
        To the maximum extent permitted by applicable law, the Platform and all courses, roadmaps, and materials are provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind, whether express or implied. While our programs aim to build industry-ready skills, participation does not guarantee employment, specific salary packages, or job placement.
      </p>
    ),
  },
  {
    id: 'limitation-of-liability',
    title: '20. Limitation of Liability',
    searchText: 'limitation liability damages indirect',
    content: (
      <p>
        To the fullest extent permitted by applicable law, LearnDepth Academy LLP and its team shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or loss of data, arising out of or related to your use of or inability to use the Platform. Nothing in these Terms limits liability that cannot legally be excluded under applicable law.
      </p>
    ),
  },
  {
    id: 'indemnification',
    title: '21. Indemnification',
    searchText: 'indemnification claims misuse violation',
    content: (
      <p>
        To the extent permitted by applicable law, you agree to indemnify and hold harmless LearnDepth Academy LLP from claims, liabilities, or expenses arising out of your breach of these Terms, misuse of the Platform, or infringement of any third-party intellectual property or rights in your submissions.
      </p>
    ),
  },
  {
    id: 'changes-to-terms',
    title: '22. Changes to These Terms',
    searchText: 'changes updates modified terms',
    content: (
      <p>
        We may update these Terms from time to time. Updated Terms will be posted on this page with an updated &ldquo;Last Updated&rdquo; date. Continued use of the Platform after updates take effect constitutes acceptance of the revised Terms.
      </p>
    ),
  },
  {
    id: 'governing-law',
    title: '23. Governing Law and Jurisdiction',
    searchText: 'governing law jurisdiction india mysuru karnataka',
    content: (
      <p>
        These Terms are governed by the laws of India. Subject to applicable consumer protection or mandatory statutory rights, disputes arising under these Terms shall be subject to the jurisdiction of the competent courts in <code>[Mysuru, Karnataka, India — Pending Legal Confirmation]</code>.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '24. Contact Information',
    searchText: 'contact email phone address mysuru',
    content: (
      <div className={styles.callout}>
        <strong>LearnDepth Academy LLP</strong><br />
        Address: #527, 8th Main Road, Mahadeshwara Badavane Layout, Metagalli, Mysuru - 570016, Karnataka, India<br />
        Email: <code>learndepthacademy@gmail.com</code><br />
        Phone: +91 9980855683
      </div>
    ),
  },
];

export default function TermsOfServicePage() {
  return (
    <LegalPageLayout
      title="Terms of Service"
      subtitle="The rules, rights, and responsibilities governing your use of LearnDepth Academy courses, assessments, projects, and certificates."
      badgeText="Terms & Conditions"
      effectiveDate="[Effective Date — Pending Final Review]"
      lastUpdated="January 1, 2027"
      seoTitle="Terms of Service | LearnDepth Academy"
      seoDescription="Read LearnDepth Academy's Terms of Service covering account eligibility, course access, intellectual property, project submissions, certificates, and acceptable use."
      canonicalUrl="https://learndepthacademy.com/terms-of-service"
      routePath="/terms-of-service"
      draftNotice={
        <>
          <strong>Working Draft Notice:</strong> These Terms of Service reflect LearnDepth Academy&apos;s current platform features (including enquiry-based membership plans and no active automated payment gateway) and contain placeholders (such as effective date and confirmed court jurisdiction) flagged for review by a qualified legal professional.
        </>
      }
      sections={TERMS_SECTIONS}
    />
  );
}
