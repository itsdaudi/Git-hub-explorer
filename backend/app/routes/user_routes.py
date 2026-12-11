import re
from flask import Blueprint, jsonify
from app.services.github_service import get_user, get_user_repos

user_bp = Blueprint("user", __name__, url_prefix="/api")

# GitHub username rules:
#   1–39 chars, alphanumeric, single hyphens permitted (not leading/trailing/double).
# Why validate at all: Flask URL-decodes %3F -> "?" before this route runs,
# so an unvalidated username is pasted into an f-string URL and could alter the request.
USERNAME_RE= re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$")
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