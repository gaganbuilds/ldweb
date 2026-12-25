// Clearly separated sample/demo review content for development preview.
// Replace with verified course-specific reviews from Supabase or approved student feedback in production.
export const SAMPLE_REVIEWS_PREVIEW = {
  isSample: true,
  averageRating: 4.7,
  totalLabel: 'Illustrative preview · 5 sample reviews',
  distribution: [
    { stars: 5, percent: 72 },
    { stars: 4, percent: 20 },
    { stars: 3, percent: 5 },
    { stars: 2, percent: 2 },
    { stars: 1, percent: 1 }
  ],
  testimonials: [
    {
      id: 'sample-python',
      studentName: null,
      courseName: 'Python Development',
      rating: 5.0,
      headline: 'A great starting point for practical Python development.',
      description:
        'The course helped me understand Python fundamentals through practical examples. The structured lessons made it easier to connect programming concepts with real-world applications.'
    },
    {
      id: 'sample-ds',
      studentName: null,
      courseName: 'Data Science',
      rating: 4.8,
      headline: 'Learning became much more practical.',
      description:
        'I enjoyed the combination of theoretical concepts and practical exercises. The learning structure helped me understand data analysis workflows and build confidence.'
    },
    {
      id: 'sample-ai',
      studentName: null,
      courseName: 'Artificial Intelligence',
      rating: 4.8,
      headline: 'An interesting introduction to Generative AI.',
      description:
        'The course introduced important AI concepts in a beginner-friendly way. The practical examples helped me understand how modern AI tools can be applied.'
    },
    {
      id: 'sample-fullstack',
      studentName: null,
      courseName: 'Full Stack Development',
      rating: 4.7,
      headline: 'A useful learning experience for aspiring developers.',
      description:
        'The structured approach to frontend and backend development made the learning journey easier to follow. I particularly appreciated the practical project-based approach.'
    },
    {
      id: 'sample-ml',
      studentName: null,
      courseName: 'Machine Learning',
      rating: 4.6,
      headline: 'Complex concepts explained in an approachable way.',
      description:
        'The learning materials helped me understand machine learning fundamentals and how different algorithms are used in practical applications.'
    }
  ]
};

export function getCourseReviewsConfig(course) {
  if (course && course.reviews && Array.isArray(course.reviews.testimonials) && course.reviews.testimonials.length > 0) {
    return {
      isSample: false,
      ...course.reviews
    };
  }
  return SAMPLE_REVIEWS_PREVIEW;
}
