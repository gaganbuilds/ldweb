import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../admin/services/supabase';

export const CANONICAL_DOMAIN = 'https://learndepthacademy.com';

let seoPagesCache = null;
let seoPagesPromise = null;

async function getSeoPagesMap() {
  if (seoPagesCache) return seoPagesCache;
  if (!seoPagesPromise) {
    seoPagesPromise = supabase
      .from('seo_pages')
      .select('*')
      .then(({ data, error }) => {
        if (error || !data) {
          seoPagesCache = {};
          return seoPagesCache;
        }
        const map = {};
        for (const row of data) {
          if (row.route_path) map[row.route_path] = row;
        }
        seoPagesCache = map;
        return map;
      })
      .catch(() => {
        seoPagesCache = {};
        return seoPagesCache;
      });
  }
  return seoPagesPromise;
}

export function normalizeCanonicalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let clean = rawUrl.trim().replace('https://www.learndepthacademy.com', CANONICAL_DOMAIN);
  if (clean.startsWith('http://learndepthacademy.com')) {
    clean = clean.replace('http://learndepthacademy.com', CANONICAL_DOMAIN);
  }
  if (clean.endsWith('/') && clean !== `${CANONICAL_DOMAIN}/`) {
    clean = clean.slice(0, -1);
  }
  return clean;
}

export default function SEOHead({
  title,
  description,
  canonicalUrl,
  routePath,
  ogType = 'website',
  ogTitle,
  ogDescription,
  ogImage = '/logo.svg',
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
  const [override, setOverride] = useState(null);

  const currentPath =
    routePath ||
    (typeof window !== 'undefined' ? window.location.pathname : '');

  useEffect(() => {
    let active = true;
    if (!currentPath || currentPath.startsWith('/admin')) return undefined;
    getSeoPagesMap().then((map) => {
      if (!active) return;
      const normalizedPath = currentPath.length > 1 && currentPath.endsWith('/')
        ? currentPath.slice(0, -1)
        : currentPath;
      setOverride(map[normalizedPath] || null);
    });
    return () => {
      active = false;
    };
  }, [currentPath]);

  const effectiveTitle = override?.seo_title?.trim() || title;
  const effectiveDescription = override?.meta_description?.trim() || description;
  const rawCanonical =
    override?.canonical_url?.trim() ||
    canonicalUrl ||
    (currentPath ? `${CANONICAL_DOMAIN}${currentPath === '/' ? '' : currentPath}` : '');
  const cleanCanonical = normalizeCanonicalUrl(rawCanonical);

  const effectiveRobots = override
    ? `${override.robots_index !== false ? 'index' : 'noindex'}, ${override.robots_follow !== false ? 'follow' : 'nofollow'}`
    : robots;

  const resolvedOgImage = override?.og_image_url?.trim() || ogImage || '/logo.svg';
  const finalOgImage = resolvedOgImage.startsWith('http')
    ? resolvedOgImage
    : `${CANONICAL_DOMAIN}${resolvedOgImage.startsWith('/') ? '' : '/'}${resolvedOgImage}`;

  const resolvedTwitterImage = override?.twitter_image_url?.trim() || twitterImage || resolvedOgImage;
  const finalTwitterImage = resolvedTwitterImage.startsWith('http')
    ? resolvedTwitterImage
    : `${CANONICAL_DOMAIN}${resolvedTwitterImage.startsWith('/') ? '' : '/'}${resolvedTwitterImage}`;

  const finalOgTitle = override?.og_title?.trim() || ogTitle || effectiveTitle;
  const finalOgDescription = override?.og_description?.trim() || ogDescription || effectiveDescription;
  const finalTwitterTitle = override?.twitter_title?.trim() || twitterTitle || finalOgTitle;
  const finalTwitterDescription = override?.twitter_description?.trim() || twitterDescription || finalOgDescription;
  const finalOgType = override?.og_type || ogType;
  const finalTwitterCard = override?.twitter_card || twitterCard;

  return (
    <Helmet>
      <title>{effectiveTitle}</title>
      <meta name="title" content={effectiveTitle} />
      <meta name="description" content={effectiveDescription} />
      <meta name="robots" content={effectiveRobots} />

      {cleanCanonical && <link rel="canonical" href={cleanCanonical} />}

      <meta property="og:type" content={finalOgType} />
      {cleanCanonical && <meta property="og:url" content={cleanCanonical} />}
      <meta property="og:title" content={finalOgTitle} />
      <meta property="og:description" content={finalOgDescription} />
      <meta property="og:image" content={finalOgImage} />
      <meta property="og:site_name" content="LearnDepth Academy" />

      <meta name="twitter:card" content={finalTwitterCard} />
      {cleanCanonical && <meta name="twitter:url" content={cleanCanonical} />}
      <meta name="twitter:title" content={finalTwitterTitle} />
      <meta name="twitter:description" content={finalTwitterDescription} />
      <meta name="twitter:image" content={finalTwitterImage} />

      {finalOgType === 'article' && author && <meta property="article:author" content={author} />}
      {finalOgType === 'article' && publishedDate && <meta property="article:published_time" content={publishedDate} />}
      {finalOgType === 'article' && modifiedDate && <meta property="article:modified_time" content={modifiedDate} />}

      {schema && (
        <script type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      )}

      {breadcrumbs && breadcrumbs.length > 0 && (
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: breadcrumbs.map((crumb, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: crumb.name,
              item: normalizeCanonicalUrl(crumb.url),
            })),
          })}
        </script>
      )}
    </Helmet>
  );
}
