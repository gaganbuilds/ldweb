import React from 'react';
import { Helmet } from 'react-helmet-async';

const DOMAIN = 'https://www.learndepthacademy.com';

export default function SEOHead({
  title,
  description,
  canonicalUrl,
  ogType = 'website',
  ogTitle,
  ogDescription,
  ogImage = '/logo.svg', // Will be absolute in usage
  twitterCard = 'summary_large_image',
  twitterTitle,
  twitterDescription,
  twitterImage,
  robots = 'index, follow',
  schema,
  breadcrumbs,
  author,
  publishedDate,
  modifiedDate,
}) {
  // Ensure we have a clean canonical URL without trailing slashes
  const cleanCanonical = canonicalUrl?.endsWith('/') && canonicalUrl !== DOMAIN + '/' 
    ? canonicalUrl.slice(0, -1) 
    : canonicalUrl;

  const resolvedOgImage = ogImage || '/logo.svg';
  const finalOgImage = resolvedOgImage.startsWith('http')
    ? resolvedOgImage
    : `${DOMAIN}${resolvedOgImage.startsWith('/') ? '' : '/'}${resolvedOgImage}`;

  const resolvedTwitterImage = twitterImage || resolvedOgImage;
  const finalTwitterImage = resolvedTwitterImage.startsWith('http')
    ? resolvedTwitterImage
    : `${DOMAIN}${resolvedTwitterImage.startsWith('/') ? '' : '/'}${resolvedTwitterImage}`;

  const finalOgTitle = ogTitle || title;
  const finalOgDescription = ogDescription || description;
  const finalTwitterTitle = twitterTitle || finalOgTitle;
  const finalTwitterDescription = twitterDescription || finalOgDescription;

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{title}</title>
      <meta name="title" content={title} />
      <meta name="description" content={description} />
      <meta name="robots" content={robots} />

      {/* Canonical URL */}
      {cleanCanonical && <link rel="canonical" href={cleanCanonical} />}

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      {cleanCanonical && <meta property="og:url" content={cleanCanonical} />}
      <meta property="og:title" content={finalOgTitle} />
      <meta property="og:description" content={finalOgDescription} />
      <meta property="og:image" content={finalOgImage} />
      <meta property="og:site_name" content="LearnDepth Academy" />

      {/* Twitter / X */}
      <meta name="twitter:card" content={twitterCard} />
      {cleanCanonical && <meta name="twitter:url" content={cleanCanonical} />}
      <meta name="twitter:title" content={finalTwitterTitle} />
      <meta name="twitter:description" content={finalTwitterDescription} />
      <meta name="twitter:image" content={finalTwitterImage} />

      {/* Article Specific Meta */}
      {ogType === 'article' && author && <meta property="article:author" content={author} />}
      {ogType === 'article' && publishedDate && <meta property="article:published_time" content={publishedDate} />}
      {ogType === 'article' && modifiedDate && <meta property="article:modified_time" content={modifiedDate} />}

      {/* Structured Data (Schema.org) */}
      {schema && (
        <script type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      )}

      {/* Breadcrumbs Schema */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": breadcrumbs.map((crumb, index) => ({
              "@type": "ListItem",
              "position": index + 1,
              "name": crumb.name,
              "item": crumb.url
            }))
          })}
        </script>
      )}
    </Helmet>
  );
}
