// Domain & URL utilities for unified learndepthacademy.com + app.learndepthacademy.com routing

const APP_ORIGIN_PROD = 'https://app.learndepthacademy.com';
const PUBLIC_ORIGIN_PROD = 'https://learndepthacademy.com';

const ALLOWED_REDIRECT_HOSTS = new Set([
  'learndepthacademy.com',
  'www.learndepthacademy.com',
  'app.learndepthacademy.com',
  'localhost',
  '127.0.0.1',
]);

export function isAppSubdomain() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'app.learndepthacademy.com' || host.startsWith('app.');
}

export function isProductionDomain() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'learndepthacademy.com' || host.endsWith('.learndepthacademy.com');
}

export function getAppBaseUrl() {
  if (import.meta.env.VITE_APP_URL) {
    return import.meta.env.VITE_APP_URL.replace(/\/$/, '');
  }
  if (typeof window === 'undefined') return APP_ORIGIN_PROD;
  if (isProductionDomain()) return APP_ORIGIN_PROD;
  return `${window.location.origin}/app`;
}

export function getPublicBaseUrl() {
  if (import.meta.env.VITE_PUBLIC_SITE_URL) {
    return import.meta.env.VITE_PUBLIC_SITE_URL.replace(/\/$/, '');
  }
  if (typeof window === 'undefined') return PUBLIC_ORIGIN_PROD;
  if (isProductionDomain()) return PUBLIC_ORIGIN_PROD;
  return window.location.origin;
}

/**
 * Returns the full URL or in-app path for a student application route.
 * On app.learndepthacademy.com, routes live at root (/dashboard, /signin).
 * On localhost/preview, routes live under /app/dashboard, /app/signin unless already on app subdomain.
 */
export function getAppUrl(path = '/dashboard') {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (typeof window === 'undefined') return `${APP_ORIGIN_PROD}${cleanPath}`;

  if (isAppSubdomain()) {
    return cleanPath;
  }

  if (isProductionDomain()) {
    return `${APP_ORIGIN_PROD}${cleanPath}`;
  }

  // Local development / preview fallback
  if (import.meta.env.VITE_APP_URL) {
    return `${import.meta.env.VITE_APP_URL.replace(/\/$/, '')}${cleanPath}`;
  }
  return `/app${cleanPath === '/' ? '' : cleanPath}`;
}

export function getPublicUrl(path = '/') {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (typeof window === 'undefined') return `${PUBLIC_ORIGIN_PROD}${cleanPath}`;

  if (!isAppSubdomain()) {
    return cleanPath;
  }

  if (isProductionDomain()) {
    return `${PUBLIC_ORIGIN_PROD}${cleanPath}`;
  }

  return cleanPath;
}

export function getAuthCallbackUrl() {
  if (typeof window === 'undefined') return `${APP_ORIGIN_PROD}/auth/callback`;
  if (isAppSubdomain()) return `${window.location.origin}/auth/callback`;
  if (isProductionDomain()) return `${APP_ORIGIN_PROD}/auth/callback`;
  return `${window.location.origin}/app/auth/callback`;
}

export function getResetPasswordUrl() {
  if (typeof window === 'undefined') return `${APP_ORIGIN_PROD}/reset-password`;
  if (isAppSubdomain()) return `${window.location.origin}/reset-password`;
  if (isProductionDomain()) return `${APP_ORIGIN_PROD}/reset-password`;
  return `${window.location.origin}/app/reset-password`;
}

/**
 * Validates redirect targets against an explicit allowlist to prevent open-redirect attacks.
 */
export function isSafeRedirectUrl(target) {
  if (!target || typeof target !== 'string') return false;
  const trimmed = target.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      ALLOWED_REDIRECT_HOSTS.has(parsed.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

export function sanitizeRedirectTarget(target, fallback = '/dashboard') {
  if (isSafeRedirectUrl(target)) {
    const trimmed = target.trim();
    const isSigninLoop =
      trimmed === '/signin' ||
      trimmed === '/app/signin' ||
      trimmed.endsWith('/signin');
    if (!isSigninLoop) {
      return trimmed;
    }
  }
  return getAppUrl(fallback);
}
