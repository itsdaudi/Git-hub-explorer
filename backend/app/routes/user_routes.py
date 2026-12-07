import re
from flask import Blueprint, jsonify
from app.services.github_service import get_user

user_bp = Blueprint("user", __name__, url_prefix="/api")

# GitHub username rules:
#   1–39 chars, alphanumeric, single hyphens permitted (not leading/trailing/double).
# Why validate at all: Flask URL-decodes %3F -> "?" before this route runs,
# so an unvalidated username is pasted into an f-string URL and could alter the request.
USERNAME_RE = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$")


@user_bp.get("/users/<username>")
def user_profile(username):
    username = username.strip()

    if not username:
        return jsonify({"ok": False, "status": 400, "data": None,
                        "error": "Username is required.", "rate_limit": {}}), 400

    if not USERNAME_RE.match(username):
        return jsonify({"ok": False, "status": 400, "data": None,
                        "error": "Invalid GitHub username.", "rate_limit": {}}), 400

    result = get_user(username)                  # service always returns an envelope
    return jsonify(result), result["status"]     # HTTP status mirrors envelope status
