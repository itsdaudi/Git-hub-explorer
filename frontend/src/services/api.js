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
  try {
    // encodeURIComponent: never put raw user input into a URL path.
    const { data } = await client.get(`/users/${encodeURIComponent(username)}`);
    return data;
  } catch (e) {
    // For HTTP errors, our backend's JSON body is in e.response.data.
    // If there is no response at all (server down), we fall back below.
    const body = e.response?.data;
    const err = new Error(
      body?.error || 'Could not reach the server. Please try again.'
    );
    err.status = body?.status ?? e.response?.status;
    err.rateLimit = body?.rate_limit;
    throw err; // TanStack Query catches this and exposes it as `error`
  }
}