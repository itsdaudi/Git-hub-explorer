import re
from flask import Blueprint, jsonify, request,g
from app.services.github_service import get_user, get_user_repos,get_readme,search_users, get_rate_limit

user_bp = Blueprint("user", __name__, url_prefix="/api")

# GitHub username rules:
#   1–39 chars, alphanumeric, single hyphens permitted (not leading/trailing/double).
# Why validate at all: Flask URL-decodes %3F -> "?" before this route runs,
# so an unvalidated username is pasted into an f-string URL and could alter the request.
USERNAME_RE= re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$")

# GitHub repo names: letters, digits, dot, underscore, hyphen, up to 100 characters.
REPO_NAME_RE = re.compile(r"^[A-Za-z0-9._-]{1,100}$")

# Autocomplete input: 3-39 letters, digits or hyphens. No spaces or colons,
# so nobody can smuggle GitHub search qualifiers such as "in:email" into the query.
SUGGEST_RE = re.compile(r"^[A-Za-z0-9-]{3,39}$")

# GitHub token formats: classic "ghp_" + 36 letters/digits, or fine-grained
# "github_pat_" + letters/digits/underscores. Length is bounded on purpose.
# No whitespace is possible, which also blocks header-injection tricks.
TOKEN_RE = re.compile(r"(?:ghp_[A-Za-z0-9]{36,255}|github_pat_[A-Za-z0-9_]{20,255})")

def _check_repo_path(owner, repo):
    """
    Validate the owner and repo parts of a URL.
    Returns ((owner, repo), None) if valid, or (None, error_response) if not.
    "." and ".." match the pattern above but must be rejected: they are path
    segments with special meaning and could change which URL we call on GitHub.
    """
    owner, repo = owner.strip(), repo.strip()

    if not USERNAME_RE.match(owner):
        message = "Invalid repository owner."
    elif not REPO_NAME_RE.match(repo) or repo in (".", ".."):
        message = "Invalid repository name."
    else:
        return (owner, repo), None

    error = {"ok": False, "status": 400, "data": None,
             "error": message, "rate_limit": {}}
    return None, (jsonify(error), 400)
def _check_username(username):
    """
    Validate a username from the URL.
    Returns (clean_username, None) if valid, or (None, error_response) if not.
    One function means every route that takes a username is checked the same way.
    """
    username = username.strip()
    if not username:
        message = "Username is required."
    elif not USERNAME_RE.match(username):
        message = "Invalid GitHub username."
    else:
        return username, None

    error = {"ok": False, "status": 400, "data": None,
             "error": message, "rate_limit": {}}
    return None, (jsonify(error), 400)

@user_bp.before_request
def load_visitor_token():
    """
    Runs before every route in this blueprint. If the visitor sent their own
    GitHub token, validate it and keep it on flask.g, which exists for ONE
    request only and is discarded afterwards. The token is never stored,
    never logged, and never echoed back in a response.
    """
    if request.method == "OPTIONS":      # preflight checks carry no token
        return None

    raw = request.headers.get("X-GitHub-Token")
    if raw is None:
        return None                      # no token: the server's token is used

    token = raw.strip()
    # fullmatch (not match): the WHOLE value must fit the pattern. Plain match
    # with "$" would also accept a trailing newline.
    if not TOKEN_RE.fullmatch(token):
        error = {"ok": False, "status": 400, "data": None,
                 "error": "That doesn't look like a valid GitHub token.", "rate_limit": {}}
        return jsonify(error), 400       # note: the message does not repeat the token

    g.github_token = token
    return None


@user_bp.get("/users/<username>")
def user_profile(username):
    username, error = _check_username(username)
    if error:
        return error

    result = get_user(username)
    return jsonify(result), result["status"]


@user_bp.get("/users/<username>/repos")
def user_repos(username):
    username, error = _check_username(username)
    if error:
        return error

    result = get_user_repos(username)
    return jsonify(result), result["status"]


@user_bp.get("/repos/<owner>/<repo>/readme")
def repo_readme(owner, repo):
    parts, error = _check_repo_path(owner, repo)
    if error:
        return error

    result = get_readme(*parts)                 # parts is the (owner, repo) pair
    return jsonify(result), result["status"]

@user_bp.get("/search/users")
def suggest_users():
    q = request.args.get("q", "").strip()
    if not SUGGEST_RE.match(q):
        error = {"ok": False, "status": 400, "data": None,
                 "error": "Type at least 3 letters or numbers.", "rate_limit": {}}
        return jsonify(error), 400

    result = search_users(q)
    return jsonify(result), result["status"]

@user_bp.get("/rate-limit")
def rate_limit_status():
    # The before_request hook has already validated any X-GitHub-Token header.
    result = get_rate_limit()
    return jsonify(result), result["status"]