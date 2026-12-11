import axios from 'axios';
import { updateRateLimit } from './rateLimitStore';

// One axios instance for every backend call.
// baseURL comes from frontend/.env (only VITE_* variables reach the browser).
const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000, // give up after 15 seconds
});

/**
 * GET a path from our Flask backend and return its envelope
 * { ok, status, data, error, rate_limit }. On failure, throws an Error
 * carrying .status and .rateLimit.
 */
async function getEnvelope(path) {
  let response;
  try {
    response = await client.get(path);
  } catch (e) {
    // HTTP errors carry our backend's message in e.response.data.
    const body = e.response?.data;
    updateRateLimit(body?.rate_limit); // errors still report quota (a 429 matters most)
    const err = new Error(
      body?.error || 'Could not reach the server. Please try again.'
    );
    err.status = body?.status ?? e.response?.status;
    err.rateLimit = body?.rate_limit;
    throw err;
  }

  // Validation: a real reply from our backend is an object with a boolean `ok`.
  // Anything else (for example an HTML page from a misconfigured URL) is rejected.
  const data = response.data;
  if (!data || typeof data !== 'object' || typeof data.ok !== 'boolean') {
    throw new Error('Unexpected response from the server.');
  }
  updateRateLimit(data.rate_limit);
  return data;
}

// encodeURIComponent: never put raw user input into a URL path.
export function fetchUser(username) {
  return getEnvelope(`/users/${encodeURIComponent(username)}`);
}

export function fetchRepos(username) {
  return getEnvelope(`/users/${encodeURIComponent(username)}/repos`);
}

export function fetchReadme(owner, repo) {
  return getEnvelope(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`
  );
}

export function fetchSuggestions(query) {
  return getEnvelope(`/search/users?q=${encodeURIComponent(query)}`);
}