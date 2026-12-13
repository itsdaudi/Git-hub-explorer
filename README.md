# GitHub Explorer

Search any public GitHub username and explore their profile, repositories and READMEs.
React + Vite frontend, Flask backend proxy, GitHub REST API v3.

**Live demo:** _coming soon (deployment on Vercel)_

## Features

- Username search with debounced autocomplete and recent-search history
- Profile header, account statistics, contact and account metadata
- Public repository list with sorting (stars, forks, updated, name), keyword and language filters, fork toggle and pagination
- Repository detail modal with license, issues, topics, clone URL and a safely rendered Markdown README
- GitHub API quota indicator with reset countdown
- Friendly empty, error and retry states, plus error boundaries so one broken section never blanks the page
- Optional personal GitHub token for a separate rate limit (kept in memory only)

## Architecture

```
Browser (React/Vite)  ->  Flask API proxy  ->  GitHub REST API v3
   no secrets             holds GITHUB_TOKEN      public data
```

The browser never talks to GitHub directly. Flask validates input, attaches the server token,
applies timeouts, slims and validates GitHub's responses, and returns one consistent JSON shape:
`{ ok, status, data, error, rate_limit }`.

Design decisions:

- GitHub cannot sort a user's repos by stars or forks, so Flask fetches all pages (capped at 1,000 repos)
  and the browser sorts, filters and paginates in memory. Instant, and always correct.
- The GitHub token never leaves the server. A visitor's own token is sent per request in the
  `X-GitHub-Token` header, used for that request only, and never stored or logged. In the browser it
  lives in memory only (not localStorage), so a refresh clears it.
- Public lookups are sent with `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`.
  Anything made with a visitor's token, and every error, is `private, no-store` or `no-store`.
- README Markdown is rendered with react-markdown, which does not execute raw HTML; unsafe link
  protocols are blocked and relative links are rewritten to GitHub.

## Project structure

```
backend/   Flask API (app/routes, app/services, app/utils, config.py, index.py, tests/)
frontend/  React app (src/components, hooks, services, utils)
.env.example
```

## API

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Health check |
| `GET /api/users/<username>` | Profile |
| `GET /api/users/<username>/repos` | All public repos (slimmed) |
| `GET /api/repos/<owner>/<repo>/readme` | Decoded README text |
| `GET /api/search/users?q=` | Autocomplete suggestions |
| `GET /api/rate-limit` | Free quota check for the token in use |

## Run locally

Requirements: Python 3.12+, Node 20.19+ (or 22.12+).

1. Create a fine-grained GitHub token with "Public repositories (read-only)" access.
2. Backend:

```
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp ../.env.example .env        # then edit backend/.env (NOT .env.example) and put your token there
python run.py                  # http://127.0.0.1:5000
```

3. Frontend:

```
cd frontend
npm install
echo "VITE_API_BASE_URL=http://localhost:5000/api" > .env
npm run dev                    # http://localhost:5173
```

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `GITHUB_TOKEN` | backend | Server-side GitHub token (never sent to the browser) |
| `FRONTEND_ORIGIN` | backend | The one origin allowed by CORS |
| `REQUEST_TIMEOUT` | backend | Seconds before a GitHub call times out (default 10) |
| `VITE_API_BASE_URL` | frontend | Backend API URL (build-time) |

## Tests

```
cd backend && pytest        # API behaviour with GitHub mocked: failures, validation, headers, tokens
cd frontend && npm test     # sort, filter, pagination, formatting, history, errors, token rules, README safety
```

## Security notes

- Real secrets live only in `backend/.env` (gitignored). `.env.example` holds placeholders.
- Usernames, repo names, search text and tokens are validated on the server before any GitHub call.
- CORS allows only the configured frontend origin and only the headers the app needs.
- Responses carry `nosniff` and `no-referrer` headers.

## Known limitations

- Accounts with more than 1,000 public repositories show the first 1,000 (the UI says so).
- READMEs longer than 100,000 characters are truncated (the UI says so).
- Dark mode follows the system setting; there is no manual toggle yet.
- Single-page app: searches do not have shareable URLs yet.
