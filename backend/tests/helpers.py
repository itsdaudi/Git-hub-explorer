"""Shared test helpers: a pretend `requests` response and sample GitHub payloads."""
import base64

RATE_HEADERS = {
    "X-RateLimit-Limit": "5000",
    "X-RateLimit-Remaining": "4990",
    "X-RateLimit-Reset": "1796664073",
}
LIMITED_HEADERS = {
    "X-RateLimit-Limit": "60",
    "X-RateLimit-Remaining": "0",
    "X-RateLimit-Reset": "1796664073",
}


class FakeResponse:
    """Just enough of requests.Response for github_service.py to work with."""

    def __init__(self, status=200, body=None, headers=None, links=None, invalid_json=False):
        self.status_code = status
        self._body = body
        self.headers = dict(RATE_HEADERS if headers is None else headers)
        self.links = links or {}
        self._invalid_json = invalid_json

    @property
    def ok(self):
        return self.status_code < 400

    def json(self):
        if self._invalid_json:
            raise ValueError("response is not JSON")
        return self._body


def user_body(login="octocat", **over):
    body = {
        "login": login, "name": "The Octocat", "avatar_url": "https://example.test/a.png",
        "html_url": f"https://github.test/{login}", "public_repos": 8, "followers": 10,
    }
    body.update(over)
    return body


def repo_body(name="hello", **over):
    body = {
        "id": sum(map(ord, name)), "name": name, "full_name": f"octocat/{name}",
        "description": "A test repo", "html_url": f"https://github.test/octocat/{name}",
        "clone_url": f"https://github.test/octocat/{name}.git", "language": "Python",
        "topics": ["demo"], "stargazers_count": 3, "forks_count": 1, "open_issues_count": 0,
        "fork": False, "archived": False, "license": {"name": "MIT License"},
        "updated_at": "2026-12-01T00:00:00Z",
        "owner": {"login": "octocat"},  # a field our API must NOT pass through
    }
    body.update(over)
    return body


def readme_body(content):
    """GitHub sends README files as Base64. `content` may be str or bytes."""
    raw = content if isinstance(content, bytes) else content.encode()
    return {"name": "README.md", "encoding": "base64",
            "content": base64.b64encode(raw).decode()}
