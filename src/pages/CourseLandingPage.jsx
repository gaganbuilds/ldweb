import { useState, useEffect } from 'react';
import { useParams, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../admin/hooks/useAuth';
import { supabase } from '../admin/services/supabase';
import { getAppUrl } from '../utils/platformUrls';
import SEOHead from '../components/SEOHead';
import { buildCourseSchema } from '../utils/schemaBuilders';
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
  const navigate = useNavigate();
  const { session } = useAuth();
  const resolvedSlug = slug || defaultSlug;
  const course = getCourseLandingBySlug(resolvedSlug);
  const [dbCourseSeo, setDbCourseSeo] = useState(null);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [selectedProgramName, setSelectedProgramName] = useState('');

  const handleStartFreeAuth = () => {
    const target = getAppUrl(session ? '/dashboard' : '/signin');
    if (target.startsWith('http')) {
      window.location.href = target;
    } else {
      navigate(target);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [resolvedSlug]);

  useEffect(() => {
    let active = true;
    const fetchPublishedSeo = async () => {
      if (!resolvedSlug) return;
      const { data } = await supabase
        .from('courses')
        .select(
          'slug, title, short_description, thumbnail_url, publication_status, visibility, seo_title, seo_description, canonical_url, seo_index, seo_follow, og_title, og_description, og_image_url, twitter_title, twitter_description, twitter_image_url'
        )
        .eq('slug', resolvedSlug)
        .eq('publication_status', 'published')
        .neq('visibility', 'private')
        .maybeSingle();
      if (active) {
        setDbCourseSeo(data || null);
      }
    };
    fetchPublishedSeo();
    return () => {
      active = false;
    };
  }, [resolvedSlug]);

  if (!course) {
    return <Navigate to="/404" replace />;
  }

  const openEnquiry = (programLabel) => {
    setSelectedProgramName(programLabel || course.enrollment.programName);
    setIsEnquiryOpen(true);
  };

  const resolvedSeoTitle = dbCourseSeo?.seo_title?.trim() || course.seoTitle;
  const resolvedSeoDescription = dbCourseSeo?.seo_description?.trim() || course.description;
  const resolvedCanonical =
    dbCourseSeo?.canonical_url?.trim() || `https://learndepthacademy.com/courses/${course.slug}`;
  const resolvedRobots = dbCourseSeo
    ? `${dbCourseSeo.seo_index !== false ? 'index' : 'noindex'}, ${dbCourseSeo.seo_follow !== false ? 'follow' : 'nofollow'}`
    : 'index, follow';

  return (
    <>
      <SEOHead
        title={resolvedSeoTitle}
        description={resolvedSeoDescription}
        canonicalUrl={resolvedCanonical}
        robots={resolvedRobots}
        ogTitle={dbCourseSeo?.og_title?.trim() || resolvedSeoTitle}
        ogDescription={dbCourseSeo?.og_description?.trim() || resolvedSeoDescription}
        ogImage={dbCourseSeo?.og_image_url?.trim() || dbCourseSeo?.thumbnail_url || '/logo.svg'}
        twitterTitle={dbCourseSeo?.twitter_title?.trim() || dbCourseSeo?.og_title?.trim() || resolvedSeoTitle}
        twitterDescription={dbCourseSeo?.twitter_description?.trim() || dbCourseSeo?.og_description?.trim() || resolvedSeoDescription}
        twitterImage={dbCourseSeo?.twitter_image_url?.trim() || dbCourseSeo?.og_image_url?.trim() || dbCourseSeo?.thumbnail_url || '/logo.svg'}
        schema={buildCourseSchema({ ...course, ...(dbCourseSeo || {}) })}
        breadcrumbs={[
          { name: 'Home', url: 'https://learndepthacademy.com/' },
          { name: 'Courses', url: 'https://learndepthacademy.com/courses/python-full-stack-development' },
          { name: course.fullTitle || course.title, url: resolvedCanonical },
        ]}
      />

      <main>
        <CourseHero
          course={course}
          onStartCourse={handleStartFreeAuth}
        />
        <CourseDetailsSection
          course={course}
          onStartCourse={handleStartFreeAuth}
        />
        <CourseCurriculumSection
          course={course}
          onStartCourse={handleStartFreeAuth}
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
