import pytest
import requests

from tests.helpers import (
    LIMITED_HEADERS, FakeResponse, readme_body, repo_body, user_body,
)

# A well-formed token, built at run time so no token-shaped text sits in this file.
GOOD_TOKEN = "ghp_" + "a" * 36

USER = "/api/users/octocat"
REPOS = "/api/users/octocat/repos"
README = "/api/repos/octocat/hello/readme"
ALL_GITHUB_PATHS = [USER, REPOS, README]


def get_json(client, path, **kwargs):
    resp = client.get(path, **kwargs)
    return resp.status_code, resp.get_json()


# ---------- profile ----------

def test_existing_user(client, mock_github):
    mock_github.add(FakeResponse(200, user_body("octocat")))
    status, body = get_json(client, USER)
    assert status == 200
    assert body["ok"] is True
    assert body["data"]["login"] == "octocat"
    assert body["rate_limit"]["remaining"] == "4990"


def test_nonexistent_user(client, mock_github):
    mock_github.add(FakeResponse(404, {"message": "Not Found"}))
    status, body = get_json(client, "/api/users/ghost")
    assert status == 404
    assert body["ok"] is False
    assert "not found" in body["error"].lower()


def test_request_has_timeout_accept_header_and_correct_url(client, mock_github):
    mock_github.add(FakeResponse(200, user_body()))
    client.get(USER)
    call = mock_github.calls[0]
    assert call["timeout"] == 2
    assert call["headers"]["Accept"] == "application/vnd.github+json"
    assert call["url"] == "https://api.github.test/users/octocat"


# ---------- input validation: rejected before any GitHub call ----------

@pytest.mark.parametrize("path", [
    "/api/users/%20",                         # blank
    "/api/users/bad%3Fname",                  # query-string character
    "/api/users/octocat-",                    # trailing hyphen
    "/api/users/-octocat",                    # leading hyphen
    "/api/users/a--b",                        # double hyphen
    "/api/users/" + "a" * 40,                 # 40 characters (limit is 39)
    "/api/repos/octocat/%2E%2E/readme",       # path trick
    "/api/repos/bad%3Fowner/hello/readme",
    "/api/repos/octocat/bad%3Fname/readme",
    "/api/search/users",                      # missing q
    "/api/search/users?q=oc",                 # too short
    "/api/search/users?q=octo%20in:email",    # smuggled search qualifier
])
def test_invalid_input_is_rejected_before_any_github_call(client, mock_github, path):
    status, body = get_json(client, path)
    assert status == 400
    assert body["ok"] is False
    assert mock_github.calls == []


# ---------- failures from GitHub ----------

@pytest.mark.parametrize("path", ALL_GITHUB_PATHS)
def test_timeout_becomes_504(client, mock_github, path):
    mock_github.add(requests.Timeout())
    status, body = get_json(client, path)
    assert status == 504
    assert body["ok"] is False


@pytest.mark.parametrize("path", ALL_GITHUB_PATHS)
def test_network_error_becomes_502_without_leaking_details(client, mock_github, path):
    mock_github.add(requests.ConnectionError("secret-internal-host:9999 refused"))
    status, body = get_json(client, path)
    assert status == 502
    assert "secret-internal-host" not in str(body)


@pytest.mark.parametrize("path", ALL_GITHUB_PATHS)
def test_exhausted_quota_becomes_429(client, mock_github, path):
    mock_github.add(FakeResponse(403, {"message": "rate limit"}, headers=LIMITED_HEADERS))
    status, body = get_json(client, path)
    assert status == 429
    assert body["rate_limit"]["remaining"] == "0"


@pytest.mark.parametrize("path", ALL_GITHUB_PATHS)
def test_non_json_reply_becomes_502(client, mock_github, path):
    mock_github.add(FakeResponse(200, invalid_json=True))
    status, body = get_json(client, path)
    assert status == 502
    assert body["error"] == "Unexpected response from GitHub."


@pytest.mark.parametrize("path, wrong_shape", [
    (USER, []),                                        # a list instead of an object
    (USER, {"message": "no login field here"}),        # an object without a login
    (REPOS, {"message": "an object, not a list"}),
    (README, {"name": "README.md"}),                   # content and encoding missing
])
def test_wrong_shape_reply_becomes_502(client, mock_github, path, wrong_shape):
    mock_github.add(FakeResponse(200, wrong_shape))
    status, body = get_json(client, path)
    assert status == 502
    assert body["error"] == "Unexpected response from GitHub."


# ---------- repositories ----------

def test_user_with_no_repos(client, mock_github):
    mock_github.add(FakeResponse(200, []))
    status, body = get_json(client, REPOS)
    assert status == 200
    assert body["data"] == {"repos": [], "truncated": False}


def test_repos_are_fetched_across_pages(client, mock_github):
    mock_github.add(FakeResponse(200, [repo_body(f"r{i}") for i in range(100)],
                                 links={"next": {"url": "x"}}))
    mock_github.add(FakeResponse(200, [repo_body(f"s{i}") for i in range(5)]))
    status, body = get_json(client, REPOS)
    assert status == 200
    assert len(body["data"]["repos"]) == 105
    assert body["data"]["truncated"] is False
    assert [c["params"]["page"] for c in mock_github.calls] == [1, 2]


def test_repo_list_is_capped_and_flagged_truncated(client, mock_github):
    for _ in range(10):
        mock_github.add(FakeResponse(200, [repo_body("x")], links={"next": {"url": "x"}}))
    status, body = get_json(client, REPOS)
    assert status == 200
    assert body["data"]["truncated"] is True
    assert len(mock_github.calls) == 10  # never more than the page cap


def test_repo_with_missing_fields_gets_safe_defaults(client, mock_github):
    mock_github.add(FakeResponse(200, [repo_body(
        "bare", description=None, language=None, license=None,
        topics=None, stargazers_count=None, forks_count=None)]))
    _, body = get_json(client, REPOS)
    repo = body["data"]["repos"][0]
    assert repo["description"] is None
    assert repo["language"] is None
    assert repo["license"] is None
    assert repo["topics"] == []
    assert repo["stargazers_count"] == 0
    assert repo["forks_count"] == 0


def test_repo_payload_is_slimmed(client, mock_github):
    mock_github.add(FakeResponse(200, [repo_body("hello")]))
    _, body = get_json(client, REPOS)
    repo = body["data"]["repos"][0]
    assert "owner" not in repo
    assert repo["license"] == "MIT License"


# ---------- README ----------

def test_readme_is_decoded(client, mock_github):
    mock_github.add(FakeResponse(200, readme_body("# Hello\n\nWorld")))
    status, body = get_json(client, README)
    assert status == 200
    assert body["data"]["content"] == "# Hello\n\nWorld"
    assert body["data"]["truncated"] is False


def test_missing_readme(client, mock_github):
    mock_github.add(FakeResponse(404, {"message": "Not Found"}))
    status, body = get_json(client, README)
    assert status == 404
    assert body["error"] == "This repository has no README."


def test_undecodable_readme(client, mock_github):
    # 5 characters can never be valid Base64
    mock_github.add(FakeResponse(200, {"name": "README.md", "encoding": "base64",
                                       "content": "abcde"}))
    status, body = get_json(client, README)
    assert status == 502
    assert body["error"] == "Could not decode the README."


def test_huge_readme_is_truncated(client, mock_github):
    mock_github.add(FakeResponse(200, readme_body("x" * 150_000)))
    _, body = get_json(client, README)
    assert len(body["data"]["content"]) == 100_000
    assert body["data"]["truncated"] is True


def test_readme_with_invalid_utf8_does_not_crash(client, mock_github):
    mock_github.add(FakeResponse(200, readme_body(b"ok \xff\xfe")))
    status, body = get_json(client, README)
    assert status == 200
    assert body["data"]["content"].startswith("ok ")


# ---------- autocomplete ----------

def test_autocomplete_returns_slim_users_and_hides_the_search_quota(client, mock_github):
    mock_github.add(FakeResponse(200, {"items": [
        {"login": "octocat", "avatar_url": "u", "id": 1, "extra": "x"}]}))
    status, body = get_json(client, "/api/search/users?q=octo")
    assert status == 200
    assert body["data"]["users"] == [{"login": "octocat", "avatar_url": "u"}]
    assert body["rate_limit"] == {}  # the small search quota must not reach the badge
    assert mock_github.calls[0]["params"]["q"] == "octo in:login"


def test_autocomplete_quota_exhausted(client, mock_github):
    mock_github.add(FakeResponse(403, {"message": "rate limit"}))
    status, _ = get_json(client, "/api/search/users?q=octo")
    assert status == 429


# ---------- visitor token ----------

def test_server_token_is_used_by_default(client, mock_github):
    mock_github.add(FakeResponse(200, user_body()))
    client.get(USER)
    assert mock_github.calls[0]["headers"]["Authorization"] == "Bearer server-token-for-tests"


def test_visitor_token_replaces_the_server_token(client, mock_github):
    mock_github.add(FakeResponse(200, user_body()))
    client.get(USER, headers={"X-GitHub-Token": GOOD_TOKEN})
    assert mock_github.calls[0]["headers"]["Authorization"] == f"Bearer {GOOD_TOKEN}"


def test_visitor_token_is_not_remembered_for_the_next_request(client, mock_github):
    mock_github.add(FakeResponse(200, user_body()))
    mock_github.add(FakeResponse(200, user_body()))
    client.get(USER, headers={"X-GitHub-Token": GOOD_TOKEN})
    client.get(USER)
    assert mock_github.calls[1]["headers"]["Authorization"] == "Bearer server-token-for-tests"


@pytest.mark.parametrize("bad", [
    "not-a-token",
    "ghp_" + "a" * 10,           # too short
    "ghp_ " + "a" * 36,          # space inside
    GOOD_TOKEN + "x y",          # trailing junk
])
def test_malformed_token_is_rejected_and_never_echoed(client, mock_github, bad):
    resp = client.get(USER, headers={"X-GitHub-Token": bad})
    assert resp.status_code == 400
    assert bad not in resp.get_data(as_text=True)
    assert mock_github.calls == []


def test_github_rejecting_a_visitor_token_gives_a_clear_401(client, mock_github):
    mock_github.add(FakeResponse(401, {"message": "Bad credentials"}))
    status, body = get_json(client, USER, headers={"X-GitHub-Token": GOOD_TOKEN})
    assert status == 401
    assert "rejected your token" in body["error"]


def test_github_rejecting_the_server_token_stays_generic(client, mock_github):
    mock_github.add(FakeResponse(401, {"message": "Bad credentials"}))
    status, body = get_json(client, USER)
    assert status == 502
    assert "your token" not in body["error"]


# ---------- rate-limit endpoint ----------

def test_rate_limit_endpoint_reports_quota_and_token_source(client, mock_github):
    core = {"resources": {"core": {"limit": 5000, "remaining": 4321, "reset": 1796664073}}}
    mock_github.add(FakeResponse(200, core))
    status, body = get_json(client, "/api/rate-limit")
    assert status == 200
    assert body["data"] == {"using_own_token": False}
    assert body["rate_limit"] == {"limit": "5000", "remaining": "4321", "reset": "1796664073"}

    mock_github.add(FakeResponse(200, core))
    _, body = get_json(client, "/api/rate-limit", headers={"X-GitHub-Token": GOOD_TOKEN})
    assert body["data"]["using_own_token"] is True


# ---------- platform behaviour ----------

def test_health_check(client):
    status, body = get_json(client, "/api/health")
    assert status == 200
    assert body["ok"] is True


def test_unknown_route_returns_json_404(client):
    status, body = get_json(client, "/api/does-not-exist")
    assert status == 404
    assert body["ok"] is False


def test_wrong_method_returns_json_405(client):
    resp = client.post(USER)
    assert resp.status_code == 405
    assert resp.get_json()["ok"] is False


def test_cors_allows_only_the_frontend_origin(app, client):
    origin = app.config["FRONTEND_ORIGIN"]
    asked = {"Access-Control-Request-Method": "GET",
             "Access-Control-Request-Headers": "x-github-token"}

    allowed = client.options(USER, headers={"Origin": origin, **asked})
    assert allowed.headers.get("Access-Control-Allow-Origin") == origin
    assert "x-github-token" in allowed.headers.get("Access-Control-Allow-Headers", "").lower()

    other = client.options(USER, headers={"Origin": "http://evil.example", **asked})
    assert "Access-Control-Allow-Origin" not in other.headers
