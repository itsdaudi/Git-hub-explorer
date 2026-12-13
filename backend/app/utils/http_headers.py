"""Headers added to every API response: caching rules plus basic security headers."""
from flask import g, request

# Endpoints whose successful answers contain only public GitHub data.
CACHEABLE_ENDPOINTS = {
    "user.user_profile",
    "user.user_repos",
    "user.repo_readme",
    "user.suggest_users",
}

# Vercel's edge may keep a copy for 5 minutes, then serve it for up to 10 more
# minutes while it quietly refreshes in the background.
PUBLIC_CACHE = "public, s-maxage=300, stale-while-revalidate=600"


def add_response_headers(response):
    if g.get("github_token"):
        # The request carried a visitor's own token. Nothing made with it may ever
        # be stored by a shared cache.
        policy = "private, no-store"
    elif (
        request.method in ("GET", "HEAD")
        and response.status_code == 200
        and request.endpoint in CACHEABLE_ENDPOINTS
    ):
        policy = PUBLIC_CACHE
    else:
        # Errors, rejected input, /health and /rate-limit: always fresh.
        policy = "no-store"

    response.headers["Cache-Control"] = policy
    # A cache that honors Vary keeps token and no-token requests apart.
    response.vary.add("X-GitHub-Token")
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response
