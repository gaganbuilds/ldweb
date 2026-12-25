import { useState, useEffect } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import SEOHead from '../components/SEOHead';
import CourseHero from '../components/CourseHero';
import CourseDetailsSection from '../components/CourseDetailsSection';
import CourseCurriculumSection from '../components/CourseCurriculumSection';
import CourseReviewsSection from '../components/CourseReviewsSection';
import CourseProPlusSection from '../components/CourseProPlusSection';
import RelatedCoursesSection from '../components/RelatedCoursesSection';
import Footer from '../components/Footer';
import ProgramEnquiryModal from '../components/ProgramEnquiryModal';
import { getCourseLandingBySlug } from '../data/courseLandingData';
import { programsData } from '../data/programsData';

const PROGRAMS_LIST = Object.values(programsData).map((prog) => ({
  id: prog.id,
  title: prog.title
}));

export default function CourseLandingPage({ defaultSlug = 'python-full-stack-development' }) {
  const { slug } = useParams();
  const resolvedSlug = slug || defaultSlug;
  const course = getCourseLandingBySlug(resolvedSlug);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [selectedProgramName, setSelectedProgramName] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [resolvedSlug]);

  if (!course) {
    return <Navigate to="/404" replace />;
  }

  const openEnquiry = (programLabel) => {
    setSelectedProgramName(programLabel || course.enrollment.programName);
    setIsEnquiryOpen(true);
  };

  return (
    <>
      <SEOHead
        title={course.seoTitle}
        description={course.description}
        canonicalUrl={`https://www.learndepthacademy.com/courses/${course.slug}`}
      />

      <main>
        <CourseHero
          course={course}
          onStartCourse={() => openEnquiry(course.enrollment.programName)}
        />
        <CourseDetailsSection
          course={course}
          onStartCourse={() => openEnquiry(course.enrollment.programName)}
        />
        <CourseCurriculumSection
          course={course}
          onStartCourse={() => openEnquiry(course.enrollment.programName)}
        />
        <CourseReviewsSection course={course} />
        <CourseProPlusSection
          course={course}
          onExploreProPlus={() => openEnquiry(course.proPlus?.title || `${course.fullTitle} Pro+`)}
        />
        <RelatedCoursesSection currentSlug={course.slug} />
      </main>

      <Footer />

      <ProgramEnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        selectedProgramId={course.enrollment.programId}
        selectedProgramName={selectedProgramName || course.enrollment.programName}
        programsList={PROGRAMS_LIST}
      />
    </>
  );
}
