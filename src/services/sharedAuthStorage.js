// Cross-subdomain cookie storage adapter for Supabase Auth.
// Shares session state across learndepthacademy.com and app.learndepthacademy.com
// using chunked parent-domain cookies (SameSite=Lax, Secure on HTTPS),
// with seamless localhost support for development.

const CHUNK_SIZE = 3500;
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

function parseCookies() {
  if (typeof document === 'undefined') return {};
  const map = {};
  const raw = document.cookie ? document.cookie.split('; ') : [];
  for (const part of raw) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const name = decodeURIComponent(part.slice(0, eqIdx));
    const value = decodeURIComponent(part.slice(eqIdx + 1));
    map[name] = value;
  }
  return map;
}

function writeCookie(name, value, maxAgeSeconds) {
  if (typeof document === 'undefined') return;
  const domain = getRootCookieDomain();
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
  writeCookie(name, '', 0);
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

    if (cookies[key] !== undefined) {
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

    // Clear previous chunks first
    this.removeItem(key);

    if (value.length <= CHUNK_SIZE) {
      writeCookie(key, value, maxAge);
    } else {
      const totalChunks = Math.ceil(value.length / CHUNK_SIZE);
      for (let i = 0; i < totalChunks; i += 1) {
        const slice = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        writeCookie(`${key}.${i}`, slice, maxAge);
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

    let index = 0;
    while (cookies[`${key}.${index}`] !== undefined || index < 12) {
      if (cookies[`${key}.${index}`] !== undefined) {
        deleteCookie(`${key}.${index}`);
      }
      index += 1;
    }

    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
};
