import requests
from flask import current_app


def _headers() -> dict:
    """
    Build request headers for GitHub.
    The Authorization header is added ONLY here — the token never leaves this process.
    """
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    token = current_app.config["GITHUB_TOKEN"]
    if token:                                   # unauthenticated is still valid (60/hr)
        headers["Authorization"] = f"Bearer {token}"
    return headers


def _fail(status: int, message: str, rate_limit: dict | None = None) -> dict:
    """
    Uniform failure envelope. Every return path has the SAME shape:
      { ok, status, data, error, rate_limit }
    Why: the frontend has exactly one code path for errors, regardless of endpoint.
    """
    return {
        "ok": False, "status": status, "data": None,
        "error": message, "rate_limit": rate_limit or {},
    }


def get_user(username: str) -> dict:
    """
    Fetch a GitHub user profile via GET /users/{username}.
    Returns the standard envelope. Never raises — all errors become envelopes.
    """
    url = f"{current_app.config['GITHUB_API_BASE']}/users/{username}"
    try:
        resp = requests.get(
            url,
            headers=_headers(),
            timeout=current_app.config["REQUEST_TIMEOUT"],
        )
    except requests.Timeout:
        return _fail(504, "GitHub request timed out. Please try again.")
    except requests.RequestException as e:
        return _fail(502, f"Network error: {e}")

    # Capture rate-limit headers on EVERY response — powers FEAT12 later.
    rate_limit = {
        "limit":     resp.headers.get("X-RateLimit-Limit"),
        "remaining": resp.headers.get("X-RateLimit-Remaining"),
        "reset":     resp.headers.get("X-RateLimit-Reset"),
    }

    if resp.status_code == 404:
        return _fail(404, f"User '{username}' not found.", rate_limit)
    if resp.status_code == 403 and rate_limit["remaining"] == "0":
        # GitHub returns 403 for exhausted limits — normalise to 429.
        return _fail(429, "GitHub rate limit exceeded.", rate_limit)
    if resp.status_code == 401:
        # Our token was rejected — a server-side problem, not the user's.
        return _fail(502, "GitHub authentication failed (check server token).", rate_limit)
    if not resp.ok:
        return _fail(resp.status_code, "GitHub API error.", rate_limit)

    return {"ok": True, "status": 200, "data": resp.json(),
            "error": None, "rate_limit": rate_limit}
