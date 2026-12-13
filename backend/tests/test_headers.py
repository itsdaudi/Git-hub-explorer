import pytest

from tests.helpers import FakeResponse, readme_body, repo_body, user_body

GOOD_TOKEN = "ghp_" + "a" * 36  # built at run time, never a real token
PUBLIC = "public, s-maxage=300, stale-while-revalidate=600"

# (path, a function that builds a normal GitHub reply for it)
CASES = [
    ("/api/users/octocat", lambda: FakeResponse(200, user_body())),
    ("/api/users/octocat/repos", lambda: FakeResponse(200, [repo_body()])),
    ("/api/repos/octocat/hello/readme", lambda: FakeResponse(200, readme_body("# Hi"))),
    ("/api/search/users?q=octo", lambda: FakeResponse(200, {"items": []})),
]
IDS = ["profile", "repos", "readme", "suggestions"]


@pytest.mark.parametrize("path, make_reply", CASES, ids=IDS)
def test_public_data_can_be_cached_at_the_edge(client, mock_github, path, make_reply):
    mock_github.add(make_reply())
    resp = client.get(path)
    assert resp.status_code == 200
    assert resp.headers["Cache-Control"] == PUBLIC


@pytest.mark.parametrize("path, make_reply", CASES, ids=IDS)
def test_anything_fetched_with_a_visitor_token_is_never_cached(client, mock_github, path, make_reply):
    mock_github.add(make_reply())
    resp = client.get(path, headers={"X-GitHub-Token": GOOD_TOKEN})
    assert resp.headers["Cache-Control"] == "private, no-store"


def test_a_visitor_token_that_github_rejects_is_not_cached(client, mock_github):
    mock_github.add(FakeResponse(401, {"message": "Bad credentials"}))
    resp = client.get("/api/users/octocat", headers={"X-GitHub-Token": GOOD_TOKEN})
    assert resp.headers["Cache-Control"] == "private, no-store"


def test_errors_are_not_cached(client, mock_github):
    mock_github.add(FakeResponse(404, {"message": "Not Found"}))
    resp = client.get("/api/users/ghost")
    assert resp.status_code == 404
    assert resp.headers["Cache-Control"] == "no-store"


def test_rejected_input_is_not_cached(client):
    resp = client.get("/api/users/bad%3Fname")
    assert resp.status_code == 400
    assert resp.headers["Cache-Control"] == "no-store"


def test_a_malformed_token_response_is_not_cached(client):
    resp = client.get("/api/users/octocat", headers={"X-GitHub-Token": "not-a-token"})
    assert resp.status_code == 400
    assert resp.headers["Cache-Control"] == "no-store"


def test_unknown_routes_are_not_cached(client):
    assert client.get("/api/does-not-exist").headers["Cache-Control"] == "no-store"


def test_health_check_is_not_cached(client):
    assert client.get("/api/health").headers["Cache-Control"] == "no-store"


def test_rate_limit_status_is_not_cached(client, mock_github):
    core = {"resources": {"core": {"limit": 5000, "remaining": 1, "reset": 1796664073}}}
    mock_github.add(FakeResponse(200, core))
    assert client.get("/api/rate-limit").headers["Cache-Control"] == "no-store"


def test_responses_vary_on_the_token_header(client, mock_github):
    mock_github.add(FakeResponse(200, user_body()))
    resp = client.get("/api/users/octocat")
    assert "X-GitHub-Token" in resp.headers.get("Vary", "")


def test_basic_security_headers_are_present(client):
    resp = client.get("/api/health")
    assert resp.headers["X-Content-Type-Options"] == "nosniff"
    assert resp.headers["Referrer-Policy"] == "no-referrer"
