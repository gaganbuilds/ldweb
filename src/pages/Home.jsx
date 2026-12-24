import Navbar from '../components/Navbar';
import SEOHead from '../components/SEOHead';
import { buildWebSiteSchema, buildOrganizationSchema } from '../utils/schemaBuilders';
import TopAnnouncementBar from '../components/TopAnnouncementBar';
import Hero from '../components/Hero';
import heroStyles from '../components/Hero.module.css';
import InternshipLeadSection from '../components/InternshipLeadSection';
import PartnerInstitutes from '../components/PartnerInstitutes';
import CorporateAISection from '../components/CorporateAISection';
import FreeLearningPaths from '../components/FreeLearningPaths';
import UpcomingBatches from '../components/UpcomingBatches';
import AITutorBanner from '../components/AITutorBanner';
import LearningPathSelector from '../components/LearningPathSelector';
import MeetMentors from '../components/MeetMentors';
import InternshipDomainsSection from '../components/InternshipDomainsSection';
import AIWorkshopCTA from '../components/AIWorkshopCTA';
import LearnerJourney from '../components/LearnerJourney';
import LearnerTestimonials from '../components/LearnerTestimonials';
import MediaSpotlight from '../components/MediaSpotlight';
import CommunityTestimonials from '../components/CommunityTestimonials';
import BlogSlider from '../components/BlogSlider';
import CareerGuidanceSection from '../components/CareerGuidanceSection';
import CareerLearningPaths from '../components/CareerLearningPaths';
import CareerCTASection from '../components/CareerCTASection';
import FAQSection from '../components/FAQSection';
import Footer from '../components/Footer';

export default function Home() {
  return (
    <>
      <SEOHead 
        title="LearnDepth Academy | Industry-Ready Courses, Internships & Career Programs"
        description="LearnDepth Academy helps students and professionals build industry-ready skills through technology courses, internships, mentorship, workshops and career-focused programs."
        canonicalUrl="https://www.learndepthacademy.com"
        schema={[buildWebSiteSchema(), buildOrganizationSchema()]}
      />
      <TopAnnouncementBar />
      <div className={heroStyles.emeraldHeroWrapper}>
        <div className={heroStyles.gridOverlay} aria-hidden="true" />
        <Navbar variant="home" />
        <Hero />
      </div>
      <main>
        <InternshipLeadSection />
        <FreeLearningPaths />
        <UpcomingBatches />
        <PartnerInstitutes />
        <LearnerTestimonials />
        <AITutorBanner />
        <LearningPathSelector />
        <CorporateAISection />
        <LearnerJourney />
        <InternshipDomainsSection />
        <CareerLearningPaths />
        <MeetMentors />
        <CommunityTestimonials />
        <MediaSpotlight />
        <FAQSection page="home" />
        <CareerGuidanceSection />
        <CareerCTASection />
        <AIWorkshopCTA />
        <BlogSlider />
      </main>
      <Footer />
    </>
  );
}
