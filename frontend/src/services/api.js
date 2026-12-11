import axios from 'axios';

// One axios instance for every backend call.
// baseURL comes from frontend/.env (only VITE_* variables reach the browser).
const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000, // give up after 15 seconds
});

/**
 * Fetch a GitHub user through our Flask proxy.
 * Success: returns the envelope { ok, status, data, error, rate_limit }.
 * Failure: throws an Error carrying .status and .rateLimit.
 *
 * Why try/catch: axios throws on any non-2xx status. Without this, a missing
 * user would show "Request failed with status code 404" instead of the
 * friendly message our backend already wrote.
 */
export async function fetchUser(username) {
  let response;
  try {
    response = await client.get(`/users/${encodeURIComponent(username)}`);
  } catch (e) {
    // HTTP errors carry our backend's message in e.response.data.
    const body = e.response?.data;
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
  return data;
}