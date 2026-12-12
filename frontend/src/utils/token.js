// Same token shapes the backend accepts. Checking here gives instant feedback and
// avoids a pointless network request; the server still validates on its own.
const TOKEN_RE = /^(?:ghp_[A-Za-z0-9]{36,255}|github_pat_[A-Za-z0-9_]{20,255})$/;

export function isValidToken(value) {
  return typeof value === 'string' && TOKEN_RE.test(value);
}

/**
 * Only send a token over a connection that protects it: https, or plain http to
 * this computer (local development). Anything else is refused.
 * `origin` lets relative URLs like "/api" resolve against the page's own address.
 */
export function canSendToken(baseUrl, origin = globalThis.location?.origin) {
  try {
    const url = new URL(baseUrl, origin);
    if (url.protocol === 'https:') return true;
    return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch {
    return false; // unparseable: refuse
  }
}