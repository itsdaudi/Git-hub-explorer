import { parseRateLimit, formatCountdown } from './rateLimit';

/**
 * Turn an Error from api.js (it carries .status and .rateLimit) into text a
 * visitor can act on. Fixed wording is used on purpose: raw server messages
 * are written for developers and can expose internal details (for example
 * "check server token"), so they stay out of the UI.
 * Returns { title, hint, retryable }.
 */
export function describeError(error) {
  const status = error?.status;

  if (status === 400) {
    return {
      title: "That username isn't valid",
      hint: 'Use letters, numbers and single hyphens, then try again.',
      retryable: false,
    };
  }

  if (status === 404) {
    return {
      title: 'User not found',
      hint: 'Check the spelling and try again.',
      retryable: false,
    };
  }
    if (status === 401) {
    return {
      title: 'GitHub rejected your token',
      hint: 'It may be expired or revoked. Open "Use your own GitHub token" to replace or remove it.',
      retryable: false,
    };
  }

  if (status === 429) {
    const limit = parseRateLimit(error?.rateLimit);
    const msLeft = limit ? limit.reset * 1000 - Date.now() : null;

    let wait = 'Please try again in a little while.';
    if (msLeft !== null) {
      wait =
        msLeft <= 0
          ? 'The limit has just reset, so you can try again now.'
          : `Try again in about ${formatCountdown(msLeft)}.`;
    }
    return {
      title: 'GitHub rate limit reached',
      hint: `GitHub has paused requests for now. ${wait}`,
      retryable: false,
    };
  }

  if (status === 502 || status === 504) {
    return {
      title: "Can't reach GitHub right now",
      hint: 'This is usually temporary. Please try again.',
      retryable: true,
    };
  }

  // No status at all means no response: the server is down, offline, or timed out.
  if (!status) {
    return {
      title: "Can't reach the server",
      hint: 'Check your internet connection and try again.',
      retryable: true,
    };
  }

  return { title: 'Something went wrong', hint: 'Please try again.', retryable: true };
}