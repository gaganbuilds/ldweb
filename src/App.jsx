import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import AboutUs from './pages/AboutUs';
import Careers from './pages/Careers';
import ProgramDetails from './pages/ProgramDetails';
import InternshipDetails from './pages/InternshipDetails';
import NotFound from './pages/NotFound';
import JobDetails from './pages/JobDetails';
import JobCategory from './pages/JobCategory';
import JobApplication from './pages/JobApplication';
import CampusAmbassador from './pages/CampusAmbassador';
import DataSciencePage from './pages/DataSciencePage';
import HireFromUs from './pages/HireFromUs';
import CertificateVerification from './pages/CertificateVerification';
import PythonBootcampPage from './pages/PythonBootcampPage';
import Universities from './pages/Universities';
import CourseLandingPage from './pages/CourseLandingPage';
import AIForStudents from './pages/AIForStudents';
import RoadmapDetailPage from './pages/RoadmapDetailPage';

// Admin imports
import { AuthProvider } from './admin/context/AuthContext';
import AdminLayout from './admin/components/AdminLayout';
import ProtectedRoute from './admin/components/ProtectedRoute';
import AdminLogin from './admin/pages/AdminLogin';
import AdminResetPassword from './admin/pages/AdminResetPassword';
import AdminDashboard from './admin/pages/AdminDashboard';
import TestimonialList from './admin/pages/testimonials/TestimonialList';
import TestimonialForm from './admin/pages/testimonials/TestimonialForm';
import BlogList from './admin/pages/blogs/BlogList';
import BlogForm from './admin/pages/blogs/BlogForm';
import BlogDetails from './pages/BlogDetails';

// CMS Advanced Features
import AuthorList from './admin/pages/authors/AuthorList';
import AuthorForm from './admin/pages/authors/AuthorForm';
import CategoryList from './admin/pages/categories/CategoryList';
import CategoryForm from './admin/pages/categories/CategoryForm';
import TagList from './admin/pages/tags/TagList';
import AdsList from './admin/pages/ads/AdsList';
import AdForm from './admin/pages/ads/AdForm';

// CRM
import ProgramEnquiryList from './admin/pages/enquiries/ProgramEnquiryList';
import InternshipEnquiryList from './admin/pages/enquiries/InternshipEnquiryList';
import HireFromUsList from './admin/pages/enquiries/HireFromUsList';
import FormManagementOverview from './admin/pages/form-management/FormManagementOverview';
import FormSubmissionsTablePage from './admin/pages/form-management/FormSubmissionsTablePage';
import StudentList from './admin/pages/students/StudentList';
import AdminCourseList from './admin/pages/courses/AdminCourseList';
import AdminCourseForm from './admin/pages/courses/AdminCourseForm';
import AdminCourseCreateWizard from './admin/pages/courses/AdminCourseCreateWizard';
import CourseBuilderWorkspace from './admin/pages/courses/CourseBuilderWorkspace';
import CourseAnalyticsDashboard from './admin/pages/courses/CourseAnalyticsDashboard';
import LessonContentStudio from './admin/pages/courses/LessonContentStudio';
import ResourceLibrary from './admin/pages/resources/ResourceLibrary';
import AdminAssessmentDashboard from './admin/pages/assessments/AdminAssessmentDashboard';
import AssessmentBuilder from './admin/pages/assessments/AssessmentBuilder';
import AdminExerciseDashboard from './admin/pages/exercises/AdminExerciseDashboard';
import ExerciseBuilder from './admin/pages/exercises/ExerciseBuilder';
import AdminQuizManager from './admin/pages/courses/AdminQuizManager';
import AdminCourseCertificates from './admin/pages/certificates/AdminCourseCertificates';
import AdminProjectList from './admin/pages/projects/AdminProjectList';
import ProjectBuilder from './admin/pages/projects/ProjectBuilder';
import AdminProjectSubmissions from './admin/pages/projects/AdminProjectSubmissions';
import AdminMembershipPlans from './admin/pages/payments/AdminMembershipPlans';
import AdminMembershipEnquiries from './admin/pages/payments/AdminMembershipEnquiries';
import PricingPage from './pages/PricingPage';
import { isAppSubdomain } from './utils/platformUrls';
import StudentProtectedRoute from './student/components/StudentProtectedRoute';
import StudentLayout from './student/components/StudentLayout';
import SignInPage from './student/pages/auth/SignInPage';
import SignUpPage from './student/pages/auth/SignUpPage';
import ForgotPasswordPage from './student/pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './student/pages/auth/ResetPasswordPage';
import AuthCallbackPage from './student/pages/auth/AuthCallbackPage';
import StudentDashboard from './student/pages/StudentDashboard';
import StudentProfile from './student/pages/StudentProfile';
import StudentSettings from './student/pages/StudentSettings';
import ExploreCoursesPage from './student/pages/ExploreCoursesPage';
import CourseDetailsPage from './student/pages/CourseDetailsPage';
import MyLearningPage from './student/pages/MyLearningPage';
import CourseLearningWorkspace from './student/pages/CourseLearningWorkspace';
import StudentCertificatesPage from './student/pages/StudentCertificatesPage';
import CertificateDetailPage from './student/pages/CertificateDetailPage';
import StudentProjectsPage from './student/pages/StudentProjectsPage';
import ProjectDetailPage from './student/pages/ProjectDetailPage';
import MembershipManagementPage from './student/pages/MembershipManagementPage';
import InternshipApplicationList from './admin/pages/applications/InternshipApplicationList';
import PythonBootcampApplicationList from './admin/pages/applications/PythonBootcampApplicationList';

// Certificates
import CertificateList from './admin/pages/certificates/CertificateList';

// Careers
import JobCategoryList from './admin/pages/careers/JobCategoryList';
import JobCategoryForm from './admin/pages/careers/JobCategoryForm';
import JobList from './admin/pages/careers/JobList';
import JobForm from './admin/pages/careers/JobForm';
import ApplicationList from './admin/pages/careers/ApplicationList';
import ApplicationDetail from './admin/pages/careers/ApplicationDetail';
const BlogIndexPage = lazy(() => import('./pages/BlogIndexPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const TermsOfServicePage = lazy(() => import('./pages/TermsOfServicePage'));
const AdminSeoDashboard = lazy(() => import('./admin/pages/seo/AdminSeoDashboard'));
const AdminSeoPageManager = lazy(() => import('./admin/pages/seo/AdminSeoPageManager'));
const AdminKeywordManager = lazy(() => import('./admin/pages/seo/AdminKeywordManager'));
const AdminSearchConsolePage = lazy(() => import('./admin/pages/seo/AdminSearchConsolePage'));
import BottomContactBar from './components/BottomContactBar';
import GoogleReviewsTab from './components/GoogleReviewsTab';
import ApplyInternshipsTab from './components/ApplyInternshipsTab';

function PublicWidgets() {
  if (isAppSubdomain()) return null;
  if (typeof window !== 'undefined') {
    const p = window.location.pathname;
    if (p.startsWith('/admin') || p.startsWith('/app')) return null;
  }
  return (
    <>
      <BottomContactBar />
      <GoogleReviewsTab />
      <ApplyInternshipsTab />
    </>
  );
}

function App() {
  const appDomain = isAppSubdomain();

  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>}>
        <Routes>
          {appDomain ? (
            <>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/signin" element={<SignInPage />} />
              <Route path="/signup" element={<SignUpPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<AuthCallbackPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms-of-service" element={<TermsOfServicePage />} />
              <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
              <Route path="/terms" element={<Navigate to="/terms-of-service" replace />} />

              <Route element={<StudentLayout />}>
                <Route path="/courses" element={<ExploreCoursesPage />} />
                <Route path="/courses/:slug" element={<CourseDetailsPage />} />
              </Route>

              <Route element={<StudentProtectedRoute />}>
                <Route path="/courses/:slug/learn" element={<CourseLearningWorkspace />} />
                <Route element={<StudentLayout />}>
                  <Route path="/dashboard" element={<StudentDashboard />} />
                  <Route path="/my-learning" element={<MyLearningPage />} />
                  <Route path="/certificates" element={<StudentCertificatesPage />} />
                  <Route path="/certificates/:certificateId" element={<CertificateDetailPage />} />
                  <Route path="/projects" element={<StudentProjectsPage />} />
                  <Route path="/projects/:projectSlug" element={<ProjectDetailPage />} />
                  <Route path="/plans" element={<MembershipManagementPage />} />
                  <Route path="/profile" element={<StudentProfile />} />
                  <Route path="/settings" element={<StudentSettings />} />
                </Route>
              </Route>
            </>
          ) : (
            <>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-of-service" element={<TermsOfServicePage />} />
          <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
          <Route path="/terms" element={<Navigate to="/terms-of-service" replace />} />
          <Route path="/blog" element={<BlogIndexPage />} />
          <Route path="/blog/:slug" element={<BlogDetails />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/careers/jobs" element={<Careers />} />
          <Route path="/careers/jobs/:slug" element={<JobDetails />} />
          <Route path="/careers/jobs/:slug/apply" element={<JobApplication />} />
          <Route path="/careers/category/:slug" element={<JobCategory />} />
          <Route path="/programs/:slug" element={<ProgramDetails />} />
          <Route path="/internships/:slug" element={<InternshipDetails />} />
          <Route path="/campus-ambassador" element={<CampusAmbassador />} />
          <Route path="/data-science" element={<DataSciencePage />} />
          <Route path="/hire-from-us" element={<HireFromUs />} />
          <Route path="/verify-certificate" element={<CertificateVerification />} />
          <Route path="/verify-certificate/:certificateId" element={<CertificateVerification />} />
          <Route path="/python-bootcamp" element={<PythonBootcampPage />} />
          <Route path="/universities" element={<Universities />} />
          <Route path="/courses" element={<Navigate to="/courses/python-full-stack-development" replace />} />
          <Route path="/courses/:slug" element={<CourseLandingPage />} />
          <Route path="/ai-for-students" element={<AIForStudents />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/roadmaps" element={<Navigate to="/roadmaps/generative-ai" replace />} />
              <Route path="/roadmaps/:slug" element={<RoadmapDetailPage />} />

              {/* Student App Routes (local/same-origin /app prefix) */}
              <Route path="/app" element={<Navigate to="/app/dashboard" replace />} />
              <Route path="/app/signin" element={<SignInPage />} />
              <Route path="/app/signup" element={<SignUpPage />} />
              <Route path="/app/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/app/reset-password" element={<ResetPasswordPage />} />
              <Route path="/app/verify-email" element={<AuthCallbackPage />} />
              <Route path="/app/auth/callback" element={<AuthCallbackPage />} />

              <Route path="/app" element={<StudentLayout />}>
                <Route path="courses" element={<ExploreCoursesPage />} />
                <Route path="courses/:slug" element={<CourseDetailsPage />} />
              </Route>

              <Route path="/app" element={<StudentProtectedRoute />}>
                <Route path="courses/:slug/learn" element={<CourseLearningWorkspace />} />
                <Route element={<StudentLayout />}>
                  <Route path="dashboard" element={<StudentDashboard />} />
                  <Route path="my-learning" element={<MyLearningPage />} />
                  <Route path="certificates" element={<StudentCertificatesPage />} />
                  <Route path="certificates/:certificateId" element={<CertificateDetailPage />} />
                  <Route path="projects" element={<StudentProjectsPage />} />
                  <Route path="projects/:projectSlug" element={<ProjectDetailPage />} />
                  <Route path="plans" element={<MembershipManagementPage />} />
                  <Route path="profile" element={<StudentProfile />} />
                  <Route path="settings" element={<StudentSettings />} />
                </Route>
              </Route>
            </>
          )}
          
          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/reset-password" element={<AdminResetPassword />} />
          
          <Route path="/admin" element={<ProtectedRoute requireAdmin={true} />}>
            {/* The AdminLayout serves as the layout wrapper for child routes */}
            <Route element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              
              <Route path="testimonials" element={<TestimonialList />} />
              <Route path="testimonials/new" element={<TestimonialForm />} />
              <Route path="testimonials/:id/edit" element={<TestimonialForm />} />

              <Route path="blogs" element={<BlogList />} />
              <Route path="blogs/new" element={<BlogForm />} />
              <Route path="blogs/:id/edit" element={<BlogForm />} />

              {/* Authors */}
              <Route path="authors" element={<AuthorList />} />
              <Route path="authors/new" element={<AuthorForm />} />
              <Route path="authors/:id/edit" element={<AuthorForm />} />

              {/* Categories */}
              <Route path="categories" element={<CategoryList />} />
              <Route path="categories/new" element={<CategoryForm />} />
              <Route path="categories/:id/edit" element={<CategoryForm />} />

              {/* Tags */}
              <Route path="tags" element={<TagList />} />

              {/* Ads */}
              <Route path="ads" element={<AdsList />} />
              <Route path="ads/new" element={<AdForm />} />
              <Route path="ads/:id/edit" element={<AdForm />} />

              {/* Form Management CRM */}
              <Route path="form-management" element={<FormManagementOverview />} />
              <Route
                path="form-management/submissions"
                element={
                  <FormSubmissionsTablePage
                    defaultCategory="all"
                    title="All Form Submissions"
                    subtitle="Search, filter, assign, and track all enquiries across every public form"
                  />
                }
              />
              <Route
                path="form-management/university"
                element={
                  <FormSubmissionsTablePage
                    defaultCategory="university"
                    title="University Enquiries"
                    subtitle="Campus partnership, MoU, and institutional upskilling enquiries"
                  />
                }
              />
              <Route
                path="form-management/corporate-training"
                element={
                  <FormSubmissionsTablePage
                    defaultCategory="corporate-training"
                    title="Corporate Training Enquiries"
                    subtitle="Enterprise AI upskilling, team workshops, and corporate training leads"
                  />
                }
              />
              <Route
                path="form-management/hire-with-us"
                element={
                  <FormSubmissionsTablePage
                    defaultCategory="hire-with-us"
                    title="Hire With Us Enquiries"
                    subtitle="Recruiter hiring requirements and talent partnership leads"
                  />
                }
              />
              <Route
                path="form-management/partnership"
                element={
                  <FormSubmissionsTablePage
                    defaultCategory="partnership"
                    title="Partnership Enquiries"
                    subtitle="Strategic, academic, and industry partnership requests"
                  />
                }
              />
              <Route
                path="form-management/other"
                element={
                  <FormSubmissionsTablePage
                    defaultCategory="other"
                    title="Other Enquiries"
                    subtitle="Program enquiries, internship enquiries, and general website submissions"
                  />
                }
              />

              {/* Lead Management */}
              <Route path="program-enquiries" element={<ProgramEnquiryList />} />
              <Route path="internship-enquiries" element={<InternshipEnquiryList />} />
              <Route path="internship-applications" element={<InternshipApplicationList />} />
              <Route path="python-bootcamp" element={<PythonBootcampApplicationList />} />
              <Route path="hire-from-us" element={<HireFromUsList />} />

              {/* Certificates */}
              <Route path="certificates" element={<CertificateList />} />

              {/* Students & Courses */}
              <Route path="students" element={<StudentList />} />
              <Route path="courses" element={<AdminCourseList />} />
              <Route path="courses/new" element={<AdminCourseCreateWizard />} />
              <Route path="courses/:id/builder" element={<CourseBuilderWorkspace />} />
              <Route path="courses/:id/analytics" element={<CourseAnalyticsDashboard />} />
              <Route path="courses/:courseId/lessons/:lessonId/content" element={<LessonContentStudio />} />
              <Route path="resources" element={<ResourceLibrary />} />
              <Route path="courses/:id/edit" element={<AdminCourseForm />} />
              <Route path="quizzes" element={<AdminAssessmentDashboard />} />
              <Route path="assessments" element={<AdminAssessmentDashboard />} />
              <Route path="assessments/new" element={<AssessmentBuilder />} />
              <Route path="assessments/:quizId/edit" element={<AssessmentBuilder />} />
              <Route path="exercises" element={<AdminExerciseDashboard />} />
              <Route path="exercises/new" element={<ExerciseBuilder />} />
              <Route path="exercises/:exerciseId/edit" element={<ExerciseBuilder />} />
              <Route path="projects" element={<AdminProjectList />} />
              <Route path="projects/new" element={<ProjectBuilder />} />
              <Route path="projects/:projectId/edit" element={<ProjectBuilder />} />
              <Route path="project-submissions" element={<AdminProjectSubmissions />} />
              <Route path="course-certificates" element={<AdminCourseCertificates />} />
              <Route path="plans" element={<AdminMembershipPlans />} />
              <Route path="membership-enquiries" element={<AdminMembershipEnquiries />} />

              {/* Careers */}
              <Route path="jobs" element={<JobList />} />
              <Route path="jobs/new" element={<JobForm />} />
              <Route path="jobs/:id/edit" element={<JobForm />} />
              <Route path="job-categories" element={<JobCategoryList />} />
              <Route path="job-categories/new" element={<JobCategoryForm />} />
              <Route path="job-categories/:id/edit" element={<JobCategoryForm />} />
              <Route path="applications" element={<ApplicationList />} />
              <Route path="applications/:id" element={<ApplicationDetail />} />

              {/* SEO & Organic Growth */}
              <Route path="seo" element={<AdminSeoDashboard />} />
              <Route path="seo/pages" element={<AdminSeoPageManager />} />
              <Route path="seo/keywords" element={<AdminKeywordManager />} />
              <Route path="seo/search-console" element={<AdminSearchConsolePage />} />
            </Route>
          </Route>
          
          {/* Fallback */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        <PublicWidgets />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
