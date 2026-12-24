import {
  BookOpen,
  Play,
  Zap,
  GitBranch,
  Map,
  ShieldCheck,
  Briefcase,
  GraduationCap,
  Users,
  Box,
  Code2,
  Handshake,
  Building2,
  UserPlus,
  Calendar,
  Award
} from 'lucide-react';
import { UPCOMING_BATCHES } from '../components/UpcomingBatches';
import { COURSES as FREE_COURSES } from '../components/FreeLearningPaths';
import { CAREER_PATHS } from '../components/CareerLearningPaths';
import { INTERNSHIP_DOMAINS } from '../components/InternshipDomainsSection';

export const CATALOG_GROUPS = [
  {
    id: 'learn',
    title: 'Learn',
    tagline: 'Build skills, grow your career',
    icon: BookOpen,
    items: [
      { id: 'online-batches', label: 'Online Batches', icon: Play },
      { id: 'self-paced', label: 'Self-Paced Courses', icon: Zap },
      { id: 'free-path', label: 'Free Path for Every Goal', icon: GitBranch },
      { id: 'career-paths', label: 'Career Learning Paths', icon: Map },
      {
        id: 'certifications',
        label: 'Certifications',
        subLabel: 'Python Developer Certification',
        icon: ShieldCheck
      }
    ]
  },
  {
    id: 'opportunities',
    title: 'Opportunities',
    tagline: 'Kickstart your career',
    icon: Briefcase,
    items: [
      { id: 'internships', label: 'Learning-Based Internships', icon: GraduationCap },
      {
        id: 'cohort-programs',
        label: 'Cohort Programs',
        subLabel: 'LDIT Fellowship for Students',
        icon: Users
      }
    ]
  },
  {
    id: 'products',
    title: 'Products',
    tagline: null,
    icon: Box,
    items: [{ id: 'codedepth', label: 'CodeDepth', icon: Code2 }]
  },
  {
    id: 'for-business',
    title: 'For Business',
    tagline: 'Upskill. Innovate. Grow.',
    icon: Handshake,
    items: [
      { id: 'corporate-training', label: 'Corporate Training', icon: Building2 },
      { id: 'hire-with-us', label: 'Hire With Us', icon: UserPlus }
    ]
  }
];

export const CATALOG_SUBMENUS = {
  'online-batches': {
    title: 'Online Batches',
    description: 'Live interactive classes with expert mentors',
    icon: Play,
    items: UPCOMING_BATCHES.map((batch) => ({
      id: batch.id,
      label: `${batch.title} Batch`,
      meta: `${batch.startDate} · ${batch.mode}`,
      href: '/#upcoming-batches-heading',
      icon: Calendar
    })),
    footerCta: {
      label: 'View All Batches',
      href: '/#upcoming-batches-heading'
    }
  },
  'self-paced': {
    title: 'Self-Paced Courses',
    description: 'Learn at your own pace, anytime, anywhere',
    icon: Zap,
    items: FREE_COURSES.map((course) => ({
      id: course.id,
      label: course.title,
      meta: course.duration ? `${course.category} · ${course.duration}` : `${course.category} · Coming Soon`,
      href: course.available && course.href ? course.href : '/#free-paths-heading',
      icon: BookOpen
    })),
    footerCta: {
      label: 'Explore Free Courses',
      href: '/#free-paths-heading'
    }
  },
  'free-path': {
    title: 'Free Path for Every Goal',
    description: 'Start your learning journey with free learning paths',
    icon: GitBranch,
    items: FREE_COURSES.map((course) => ({
      id: `fp-${course.id}`,
      label: course.title,
      meta: course.badge,
      href: course.available && course.href ? course.href : '/#free-paths-heading',
      icon: GitBranch
    })),
    footerCta: {
      label: 'Explore All Free Paths',
      href: '/#free-paths-heading'
    }
  },
  'career-paths': {
    title: 'Career Learning Paths',
    description: 'Follow a structured path to your dream career',
    icon: Map,
    items: CAREER_PATHS.map((path) => ({
      id: path.id,
      label: path.title,
      meta: `${path.duration} · ${path.mode}`,
      href: path.href,
      icon: Map
    })),
    footerCta: {
      label: 'Explore All Learning Paths',
      href: '/#career-paths-heading'
    }
  },
  certifications: {
    title: 'Certifications',
    description: 'Get industry-recognized certification',
    icon: ShieldCheck,
    items: [
      {
        id: 'python-dev-cert',
        label: 'Python Developer Certification',
        meta: 'LearnDepth Academy Certification & Verification',
        href: '/verify-certificate',
        icon: Award
      },
      {
        id: 'python-bootcamp-cert',
        label: '30-Day Python Bootcamp',
        meta: 'Includes Certificate on Successful Completion',
        href: '/python-bootcamp',
        icon: Code2
      }
    ],
    footerCta: {
      label: 'Verify & Explore Certifications',
      href: '/verify-certificate'
    }
  },
  internships: {
    title: 'Learning-Based Internships',
    description: 'Master skills. Build your career.',
    icon: GraduationCap,
    items: INTERNSHIP_DOMAINS.map((domain) => ({
      id: domain.title,
      label: domain.title,
      meta: 'Apply via LearnDepth Internship Form',
      href: '/#internship-form',
      icon: domain.icon
    })),
    footerCta: {
      label: 'Apply for Internships',
      href: '/#internship-form'
    }
  },
  'cohort-programs': {
    title: 'Cohort Programs',
    description: 'Learn together. Build together.',
    icon: Users,
    items: [
      {
        id: 'ldit-fellowship',
        label: 'LDIT Fellowship for Students',
        meta: 'ldit.learndepthacademy.com',
        href: 'https://ldit.learndepthacademy.com',
        external: true,
        icon: Users
      }
    ],
    footerCta: {
      label: 'Open LDIT Fellowship',
      href: 'https://ldit.learndepthacademy.com',
      external: true
    }
  },
  codedepth: {
    title: 'CodeDepth',
    description: 'Practice. Build. Grow.',
    icon: Code2,
    items: [
      {
        id: 'codedepth-platform',
        label: 'CodeDepth Coding Platform',
        meta: 'codedepth.site · Practice & Build Projects',
        href: 'https://codedepth.site',
        external: true,
        icon: Code2
      }
    ],
    footerCta: {
      label: 'Visit CodeDepth',
      href: 'https://codedepth.site',
      external: true
    }
  },
  'corporate-training': {
    title: 'Corporate Training',
    description: 'Empower your team with practical AI and technology skills',
    icon: Building2,
    items: [
      {
        id: 'corp-ai-solutions',
        label: 'AI Transformation & Team Upskilling',
        meta: 'Custom AI training & workflow implementation',
        href: '/#corporate-ai-heading',
        icon: Building2
      },
      {
        id: 'corp-partner',
        label: 'Explore Corporate Solutions',
        meta: 'Connect with LearnDepth Corporate Team',
        href: '/hire-from-us',
        icon: Handshake
      }
    ],
    footerCta: {
      label: 'Explore Corporate Solutions',
      href: '/#corporate-ai-heading'
    }
  },
  'hire-with-us': {
    title: 'Hire With Us',
    description: 'Find skilled talent in AI and technology domains',
    icon: UserPlus,
    items: [
      {
        id: 'hire-talent',
        label: 'Hire Job-Ready Tech Talent',
        meta: 'Data Science, AI, Full Stack & Python',
        href: '/hire-from-us',
        icon: UserPlus
      }
    ],
    footerCta: {
      label: 'Partner With Us',
      href: '/hire-from-us'
    }
  }
};
