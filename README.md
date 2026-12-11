# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) 
in your project.

# GitHub Explorer

Search any public GitHub user and explore their profile and repositories.

React + Vite frontend, Flask backend proxy, GitHub REST API v3.

## Architecture

```
Browser (React/Vite :5173)  ->  Flask proxy (:5000)  ->  GitHub REST API v3
```

The Flask proxy holds `GITHUB_TOKEN` server-side. The browser never sees the
token and never calls `api.github.com` directly.

## Stack

- Frontend: React, Vite, Tailwind CSS v4, TanStack Query, React Router, Lucide React
- Backend: Python 3.10+, Flask, flask-cors, requests, python-dotenv
- External: GitHub REST API v3

## Layout

```
github-explorer/
├── frontend/              React app
│   └── src/
│       ├── components/    reusable UI (SearchBar, ...)
│       ├── services/      api.js, the only code that calls the backend
│       └── ...
├── backend/
│   ├── app/
│   │   ├── routes/        Flask blueprints
│   │   ├── services/      github_service.py, the only code that calls GitHub
│   │   └── __init__.py    create_app() factory
│   ├── config.py          environment variables in one place
│   ├── run.py             dev entry point (127.0.0.1:5000)
│   └── requirements.txt
├── .env.example           template, safe to commit
└── .gitignore
```

## Setup

### 1. GitHub token

Create a fine-grained personal access token with "Public repositories
(read-only)" access: https://github.com/settings/personal-access-tokens/new

### 2. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env        # then edit .env and add your GITHUB_TOKEN
python run.py                  # http://127.0.0.1:5000
```

Smoke tests:

```bash
curl -i http://localhost:5000/api/health
curl -i http://localhost:5000/api/users/octocat
curl -i http://localhost:5000/api/users/thisuserdoesnotexist12345xyz   # 404
curl -i "http://localhost:5000/api/users/bad%3Fname"                   # 400
```

### 3. Frontend

```bash
cd frontend
npm install
echo "VITE_API_BASE_URL=http://localhost:5000/api" > .env
npm run dev                    # http://localhost:5173
```

## Security notes

- `.env` files are gitignored. Never commit a real token.
- Only `VITE_*` variables reach the browser. Never put a token in one.
- Usernames are validated on the server before any GitHub request is made.
