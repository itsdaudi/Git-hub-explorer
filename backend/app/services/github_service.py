import requests
import base64
from flask import current_app, g


def _headers() -> dict:
    """
    Build request headers for GitHub.
    The Authorization header is added ONLY here — the token never leaves this process.
    """
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    token = g.get("github_token") or current_app.config["GITHUB_TOKEN"]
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

def _auth_failed(rate_limit: dict | None = None) -> dict:
    """
    GitHub answered 401 (bad credentials). Whose token was it?
    A visitor's own token: tell them, so they can fix or remove it.
    The server's token: a deployment problem the visitor can't fix, so the
    wording stays generic. The frontend shows fixed text for this case anyway.
    """
    if g.get("github_token"):
        return _fail(401, "GitHub rejected your token. It may be expired or revoked.", rate_limit)
    return _fail(502, "GitHub authentication failed (check server token).", rate_limit)


def _json(resp):
    """Parse a GitHub response body as JSON, or return None if it isn't valid JSON."""
    try:
        return resp.json()
    except ValueError:  # requests' JSONDecodeError is a ValueError
        return None


def _network_error(e, rate_limit: dict | None = None) -> dict:
    """Log the real cause on the server; send the visitor a generic message."""
    current_app.logger.warning("GitHub request failed: %s", e)
    return _fail(502, "Could not reach GitHub.", rate_limit)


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
        return _network_error(e)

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
        return _auth_failed(rate_limit)
    if not resp.ok:
        return _fail(resp.status_code, "GitHub API error.", rate_limit)

    # Validate the shape before trusting it: a profile is an object with a login.
    body = _json(resp)
    if not isinstance(body, dict) or not isinstance(body.get("login"), str):
        return _fail(502, "Unexpected response from GitHub.", rate_limit)

    return {"ok": True, "status": 200, "data": body,
            "error": None, "rate_limit": rate_limit}

# GitHub returns at most 100 repos per page. We stop after 10 pages (1,000 repos)
# so one search can never burn through the rate limit.
PER_PAGE = 100
MAX_PAGES = 10


def _rate_limit(resp) -> dict:
    """Read GitHub's rate-limit headers (same shape as in get_user)."""
    return {
        "limit":     resp.headers.get("X-RateLimit-Limit"),
        "remaining": resp.headers.get("X-RateLimit-Remaining"),
        "reset":     resp.headers.get("X-RateLimit-Reset"),
    }


def _error_from_response(resp, rate_limit: dict, not_found_message: str) -> dict:
    """Turn a failed GitHub response into our standard error envelope."""
    if resp.status_code == 404:
        return _fail(404, not_found_message, rate_limit)
    if resp.status_code == 403 and rate_limit["remaining"] == "0":
        return _fail(429, "GitHub rate limit exceeded.", rate_limit)
    if resp.status_code == 401:
        return _auth_failed(rate_limit)
    return _fail(resp.status_code, "GitHub API error.", rate_limit)


def _slim_repo(r: dict) -> dict:
    """
    Keep only the fields the UI needs. GitHub sends ~90 fields per repo;
    with hundreds of repos that is megabytes we would send for nothing.
    Null handling happens here, once, so the frontend can trust the shape:
    counts default to 0, topics default to an empty list.
    """
    license_info = r.get("license") or {}
    return {
        "id": r.get("id"),
        "name": r.get("name"),
        "full_name": r.get("full_name"),
        "description": r.get("description"),          # may be null: UI shows a fallback
        "html_url": r.get("html_url"),
        "clone_url": r.get("clone_url"),
        "language": r.get("language"),                # may be null
        "topics": r.get("topics") or [],
        "stargazers_count": r.get("stargazers_count") or 0,
        "forks_count": r.get("forks_count") or 0,
        "open_issues_count": r.get("open_issues_count") or 0,
        "fork": bool(r.get("fork")),
        "archived": bool(r.get("archived")),
        "license": license_info.get("name"),          # null when the repo has no license
        "updated_at": r.get("updated_at"),
    }


def get_user_repos(username: str) -> dict:
    """
    Fetch ALL public repos for a user (up to MAX_PAGES * PER_PAGE).
    Why all of them: GitHub cannot sort this endpoint by stars or forks, so the
    complete list is needed for correct sorting and filtering in the browser.
    Returns the standard envelope; data = { repos: [...], truncated: bool }.
    """
    url = f"{current_app.config['GITHUB_API_BASE']}/users/{username}/repos"
    repos = []
    rate_limit = {}
    truncated = False

    for page in range(1, MAX_PAGES + 1):
        try:
            resp = requests.get(
                url,
                headers=_headers(),
                params={"per_page": PER_PAGE, "page": page},   # requests encodes these safely
                timeout=current_app.config["REQUEST_TIMEOUT"],
            )
        except requests.Timeout:
            return _fail(504, "GitHub request timed out. Please try again.", rate_limit)
        except requests.RequestException as e:
            return _network_error(e, rate_limit)

        rate_limit = _rate_limit(resp)

        if not resp.ok:
            return _error_from_response(resp, rate_limit, f"User '{username}' not found.")

        batch = _json(resp)
        if not isinstance(batch, list):               # validate: we expect a list of repos
            return _fail(502, "Unexpected response from GitHub.", rate_limit)

        repos.extend(_slim_repo(r) for r in batch)

        # GitHub tells us whether another page exists through the Link header.
        # requests parses it into resp.links.
        if "next" not in resp.links:
            break
    else:
        # The loop used all MAX_PAGES without hitting "break": more repos exist.
        truncated = True

    return {"ok": True, "status": 200,
            "data": {"repos": repos, "truncated": truncated},
            "error": None, "rate_limit": rate_limit}

# READMEs can be large. We cap what we send so one huge file can't bloat the response.
MAX_README_CHARS = 100_000


def get_readme(owner: str, repo: str) -> dict:
    """
    Fetch and decode a repository README via GET /repos/{owner}/{repo}/readme.
    GitHub returns the file as Base64 text, so we decode it here and send the
    browser plain text. Returns the standard envelope;
    data = { content: str, name: str | None, truncated: bool }.
    """
    url = f"{current_app.config['GITHUB_API_BASE']}/repos/{owner}/{repo}/readme"
    try:
        resp = requests.get(
            url,
            headers=_headers(),
            timeout=current_app.config["REQUEST_TIMEOUT"],
        )
    except requests.Timeout:
        return _fail(504, "GitHub request timed out. Please try again.")
    except requests.RequestException as e:
        return _network_error(e)

    rate_limit = _rate_limit(resp)

    if not resp.ok:
        # A 404 here means "no README" (or no such repo); the UI shows a gentle notice.
        return _error_from_response(resp, rate_limit, "This repository has no README.")

    # Validate the shape before trusting it, as with every GitHub response.
    body = _json(resp)
    if (
        not isinstance(body, dict)
        or body.get("encoding") != "base64"
        or not isinstance(body.get("content"), str)
    ):
        return _fail(502, "Unexpected response from GitHub.", rate_limit)

    try:
        # b64decode skips the newlines GitHub inserts every 60 characters.
        raw = base64.b64decode(body["content"])
    except ValueError:  # binascii.Error is a subclass of ValueError
        return _fail(502, "Could not decode the README.", rate_limit)

    # errors="replace": a file with odd bytes shows a "?" instead of crashing the request.
    text = raw.decode("utf-8", errors="replace")
    truncated = len(text) > MAX_README_CHARS

    return {
        "ok": True, "status": 200,
        "data": {
            "content": text[:MAX_README_CHARS],
            "name": body.get("name"),
            "truncated": truncated,
        },
        "error": None, "rate_limit": rate_limit,
    }

def search_users(query: str) -> dict:
    """
    Autocomplete: GET /search/users. Returns data = { users: [{login, avatar_url}] }.
    GitHub's search API has its own small quota (about 30/minute), separate from the
    main 5,000/hour, and its rate-limit headers describe THAT bucket. We return an
    empty rate_limit on purpose so the frontend's quota badge keeps showing the
    main limit.
    """
    url = f"{current_app.config['GITHUB_API_BASE']}/search/users"
    try:
        resp = requests.get(
            url,
            headers=_headers(),
            # requests encodes the params safely. "in:login" restricts matching
            # to usernames, so a hit on someone's bio doesn't count.
            params={"q": f"{query} in:login", "per_page": 5},
            timeout=current_app.config["REQUEST_TIMEOUT"],
        )
    except requests.Timeout:
        return _fail(504, "Suggestions timed out.")
    except requests.RequestException:
        return _fail(502, "Could not load suggestions.")

    if resp.status_code in (403, 429):
        # Search quota (or a secondary limit) used up. The UI just stops suggesting.
        return _fail(429, "Suggestions are temporarily unavailable. Try again in a moment.")
    if resp.status_code == 401:
        return _auth_failed()
    if not resp.ok:
        return _fail(502, "Could not load suggestions.")

    body = _json(resp)
    items = body.get("items") if isinstance(body, dict) else None
    if not isinstance(items, list):
        return _fail(502, "Unexpected response from GitHub.")

    # Keep only what the dropdown needs.
    users = [
        {"login": i.get("login"), "avatar_url": i.get("avatar_url")}
        for i in items
        if isinstance(i, dict) and i.get("login")
    ]
    return {"ok": True, "status": 200, "data": {"users": users},
            "error": None, "rate_limit": {}}

def get_rate_limit() -> dict:
    """
    Report the quota of whichever token this request would use (the visitor's own
    if they sent one, otherwise the server's). GitHub's /rate_limit endpoint does
    NOT count against the quota, so it is safe to call to verify a token.
    data.using_own_token tells the UI which one answered.
    """
    url = f"{current_app.config['GITHUB_API_BASE']}/rate_limit"
    try:
        resp = requests.get(
            url,
            headers=_headers(),
            timeout=current_app.config["REQUEST_TIMEOUT"],
        )
    except requests.Timeout:
        return _fail(504, "GitHub request timed out. Please try again.")
    except requests.RequestException:
        # The exception text is not echoed back on purpose: this endpoint is the
        # one that handles visitor tokens, so it stays strict about what it returns.
        return _fail(502, "Could not reach GitHub.")

    if resp.status_code == 401:
        return _auth_failed()
    if not resp.ok:
        return _fail(resp.status_code, "GitHub API error.")

    # Validate the shape before trusting it, as with every GitHub response.
    body = _json(resp)
    resources = body.get("resources") if isinstance(body, dict) else None
    core = resources.get("core") if isinstance(resources, dict) else None
    if not isinstance(core, dict) or not all(k in core for k in ("limit", "remaining", "reset")):
        return _fail(502, "Unexpected response from GitHub.")

    return {
        "ok": True, "status": 200,
        "data": {"using_own_token": bool(g.get("github_token"))},
        "error": None,
        # Same shape as every other response, so the quota badge can use it directly.
        "rate_limit": {
            "limit": str(core["limit"]),
            "remaining": str(core["remaining"]),
            "reset": str(core["reset"]),
        },
    }