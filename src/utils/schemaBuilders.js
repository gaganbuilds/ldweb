const DOMAIN = 'https://learndepthacademy.com';

export const buildOrganizationSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: 'LearnDepth Academy LLP',
  url: DOMAIN,
  logo: `${DOMAIN}/logo.svg`,
  email: 'learndepthacademy@gmail.com',
  telephone: '+919980855683',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '#527, 8th Main Road, Mahadeshwara Badavane Layout, Metagalli',
    addressLocality: 'Mysuru',
    addressRegion: 'Karnataka',
    postalCode: '570016',
    addressCountry: 'IN',
  },
  sameAs: ['https://codedepth.site'],
});

export const buildLocalBusinessSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: 'LearnDepth Academy LLP',
  image: `${DOMAIN}/logo.svg`,
  url: DOMAIN,
  telephone: '+919980855683',
  email: 'learndepthacademy@gmail.com',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '#527, 8th Main Road, Mahadeshwara Badavane Layout, Metagalli',
    addressLocality: 'Mysuru',
    addressRegion: 'Karnataka',
    postalCode: '570016',
    addressCountry: 'IN',
  },
  areaServed: [
    { '@type': 'City', name: 'Mysuru' },
    { '@type': 'State', name: 'Karnataka' },
    { '@type': 'Country', name: 'India' },
  ],
});

export const buildWebSiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'LearnDepth Academy',
  url: DOMAIN,
});

export const buildArticleSchema = (article) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  mainEntityOfPage: {
    '@type': 'WebPage',
    '@id': `${DOMAIN}/blog/${article.slug}`,
  },
  headline: article.seo_title || article.title,
  description: article.seo_description || article.excerpt || article.title,
  image: article.og_image || article.featured_image_url || `${DOMAIN}/logo.svg`,
  author: {
    '@type': 'Person',
    name: article.author?.name || article.author_name || 'LearnDepth Team',
  },
  publisher: {
    '@type': 'Organization',
    name: 'LearnDepth Academy LLP',
    logo: {
      '@type': 'ImageObject',
      url: `${DOMAIN}/logo.svg`,
    },
  },
  datePublished: article.published_at || article.created_at,
  dateModified: article.updated_at || article.published_at || article.created_at,
});

export const buildJobPostingSchema = (job) => {
  let baseSalary;
  if (job.salary_visible && job.salary_min) {
    baseSalary = {
      '@type': 'MonetaryAmount',
      currency: job.salary_currency || 'INR',
      value: {
        '@type': 'QuantitativeValue',
        minValue: parseFloat(job.salary_min),
        maxValue: job.salary_max ? parseFloat(job.salary_max) : parseFloat(job.salary_min),
        unitText: job.salary_period ? job.salary_period.toUpperCase() : 'YEAR',
      },
    };
  }

  const datePosted = job.published_at || job.created_at || new Date().toISOString();
  const validThrough = job.application_deadline
    ? new Date(job.application_deadline).toISOString()
    : new Date(new Date(datePosted).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const empTypeMap = {
    'Full-time': 'FULL_TIME',
    'Part-time': 'PART_TIME',
    Internship: 'INTERN',
    Contract: 'CONTRACTOR',
    Freelance: 'CONTRACTOR',
  };
  const empType = empTypeMap[job.employment_type] || 'FULL_TIME';

  const jobLocationType =
    job.work_mode && job.work_mode.toLowerCase() === 'remote' ? 'TELECOMMUTE' : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description || job.short_description || job.title,
    datePosted,
    validThrough,
    employmentType: empType,
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company_name || 'LearnDepth Academy LLP',
      sameAs: DOMAIN,
      logo: job.company_logo_url || `${DOMAIN}/logo.svg`,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.location || 'Mysuru',
        addressRegion: 'Karnataka',
        addressCountry: 'IN',
      },
    },
    ...(jobLocationType ? { jobLocationType } : {}),
    ...(baseSalary ? { baseSalary } : {}),
  };
};

export const buildCourseSchema = (course) => {
  const courseUrl = `${DOMAIN}/courses/${course.slug || ''}`;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.fullTitle || course.title,
    description: course.seo_description || course.description || course.short_description,
    url: course.canonical_url || courseUrl,
    provider: {
      '@type': 'Organization',
      name: 'LearnDepth Academy LLP',
      sameAs: DOMAIN,
    },
  };

  if (course.difficulty_level || course.level) {
    schema.educationalLevel = course.difficulty_level || course.level;
  }
  if (course.language) {
    schema.inLanguage = course.language;
  }
  return schema;
};

export const buildCourseListSchema = (courses = []) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  itemListElement: courses.slice(0, 20).map((c, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    url: `${DOMAIN}/courses/${c.slug}`,
    name: c.fullTitle || c.title,
  })),
});
