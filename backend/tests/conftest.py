import pytest
import requests

from app import create_app


class GitHubMock:
    """Stands in for requests.get. Queue the replies you want, then inspect .calls."""

    def __init__(self):
        self.replies = []
        self.calls = []

    def add(self, reply):
        """A FakeResponse to return, or an exception instance to raise."""
        self.replies.append(reply)

    def __call__(self, url, headers=None, params=None, timeout=None, **kwargs):
        self.calls.append({"url": url, "headers": dict(headers or {}),
                           "params": params, "timeout": timeout})
        if not self.replies:
            raise AssertionError(f"Unexpected request to GitHub: {url}")
        reply = self.replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return reply


@pytest.fixture
def app():
    app = create_app()
    app.config.update(
        TESTING=True,
        GITHUB_TOKEN="server-token-for-tests",  # fake value, never a real token
        GITHUB_API_BASE="https://api.github.test",
        REQUEST_TIMEOUT=2,
    )
    return app


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def mock_github(monkeypatch):
    """Replace the network call with a queue we control. No real request is ever made."""
    mock = GitHubMock()
    monkeypatch.setattr(requests, "get", mock)
    return mock
