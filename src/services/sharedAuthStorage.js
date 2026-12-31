// Cross-subdomain cookie storage adapter for Supabase Auth.
// Shares session state across learndepthacademy.com and app.learndepthacademy.com
// using size-bounded chunked parent-domain cookies (SameSite=Lax, Secure on HTTPS),
// with seamless localhost support for development.

// Keep each encoded cookie value well below the 4096-byte browser per-cookie limit
// (leaving headroom for cookie name, Path, Domain, Max-Age, SameSite, and Secure).
const MAX_ENCODED_CHUNK_LEN = 3000;
const COOKIE_MAX_AGE_REMEMBER = 60 * 60 * 24 * 30; // 30 days
const REMEMBER_PREF_KEY = 'ld_remember_me';

function getRootCookieDomain() {
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname.toLowerCase();
  if (
    host === 'learndepthacademy.com' ||
    host.endsWith('.learndepthacademy.com')
  ) {
    return '.learndepthacademy.com';
  }
  return '';
}

function isHttps() {
  if (typeof window === 'undefined') return false;
  return window.location.protocol === 'https:';
}

function isRememberMeEnabled() {
  try {
    if (typeof window !== 'undefined' && window.localStorage.getItem(REMEMBER_PREF_KEY) === 'false') {
      return false;
    }
  } catch {
    // Ignore storage access errors
  }
  return true;
}

function safeDecodeURIComponent(str) {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

function parseCookies() {
  if (typeof document === 'undefined') return {};
  const map = {};
  const raw = document.cookie ? document.cookie.split('; ') : [];
  for (const part of raw) {
    if (!part) continue;
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const name = safeDecodeURIComponent(part.slice(0, eqIdx));
    const value = safeDecodeURIComponent(part.slice(eqIdx + 1));
    map[name] = value;
  }
  return map;
}

function writeCookie(name, value, maxAgeSeconds, domainOverride) {
  if (typeof document === 'undefined') return;
  const domain = domainOverride !== undefined ? domainOverride : getRootCookieDomain();
  const parts = [
    `${encodeURIComponent(name)}=${encodeURIComponent(value)}`,
    'Path=/',
    'SameSite=Lax',
  ];
  if (typeof maxAgeSeconds === 'number') {
    parts.push(`Max-Age=${maxAgeSeconds}`);
  }
  if (domain) parts.push(`Domain=${domain}`);
  if (isHttps()) parts.push('Secure');
  document.cookie = parts.join('; ');
}

function deleteCookie(name) {
  // Clear both parent-domain cookie and any legacy host-only cookie
  writeCookie(name, '', 0);
  if (getRootCookieDomain()) {
    writeCookie(name, '', 0, '');
  }
}

/**
 * Splits `value` into chunks whose `encodeURIComponent(chunk)` length never exceeds
 * MAX_ENCODED_CHUNK_LEN bytes, preventing browsers from silently dropping >4KB cookies.
 */
function splitValueForCookies(value) {
  const chunks = [];
  let start = 0;
  while (start < value.length) {
    // Start with a conservative raw slice, then shrink if encoded length exceeds limit
    let end = Math.min(value.length, start + MAX_ENCODED_CHUNK_LEN);
    let slice = value.slice(start, end);
    while (encodeURIComponent(slice).length > MAX_ENCODED_CHUNK_LEN && end > start + 1) {
      const ratio = MAX_ENCODED_CHUNK_LEN / encodeURIComponent(slice).length;
      end = Math.max(start + 1, start + Math.floor((end - start) * ratio * 0.95));
      slice = value.slice(start, end);
    }
    chunks.push(slice);
    start = end;
  }
  return chunks;
}

export function setRememberMePreference(remember) {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(REMEMBER_PREF_KEY, remember ? 'true' : 'false');
    }
  } catch {
    // Ignore
  }
}

export const sharedAuthStorage = {
  getItem(key) {
    if (typeof document === 'undefined') return null;
    const cookies = parseCookies();

    if (cookies[key] !== undefined && cookies[key] !== '') {
      return cookies[key];
    }

    // Reassemble chunked cookie values
    const chunks = [];
    let index = 0;
    while (cookies[`${key}.${index}`] !== undefined) {
      chunks.push(cookies[`${key}.${index}`]);
      index += 1;
    }
    if (chunks.length > 0) {
      return chunks.join('');
    }

    // Fallback to sessionStorage/localStorage for single-origin / localhost edge cases
    try {
      return window.sessionStorage.getItem(key) || window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  setItem(key, value) {
    if (typeof document === 'undefined') return;
    const remember = isRememberMeEnabled();
    const maxAge = remember ? COOKIE_MAX_AGE_REMEMBER : undefined;

    // Clear previous single/chunked cookies before writing
    this.removeItem(key);

    const chunks = splitValueForCookies(String(value));
    if (chunks.length === 1) {
      writeCookie(key, chunks[0], maxAge);
    } else {
      for (let i = 0; i < chunks.length; i += 1) {
        writeCookie(`${key}.${i}`, chunks[i], maxAge);
      }
    }

    try {
      if (remember) {
        window.localStorage.setItem(key, value);
      } else {
        window.sessionStorage.setItem(key, value);
      }
    } catch {
      // Ignore
    }
  },

  removeItem(key) {
    if (typeof document === 'undefined') return;
    const cookies = parseCookies();
    deleteCookie(key);

    // Delete all existing chunk cookies matching `${key}.<index>` plus a safety range
    const prefix = `${key}.`;
    for (const name of Object.keys(cookies)) {
      if (name.startsWith(prefix)) {
        deleteCookie(name);
      }
    }
    for (let index = 0; index < 12; index += 1) {
      if (cookies[`${key}.${index}`] !== undefined) {
        deleteCookie(`${key}.${index}`);
      }
    }

    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
};
