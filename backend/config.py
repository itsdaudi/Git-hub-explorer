# Central configuration. Imported once at startup.
# Why: one place to change API base, timeout, or CORS origin.
import os
from dotenv import load_dotenv

load_dotenv()   # reads backend/.env into os.environ (safe if the file is absent)


class Config:
    # Personal Access Token. None if unset -> unauthenticated (60 req/hr).
    GITHUB_TOKEN = os.getenv("GITHUB_TOKEN")

    # GitHub REST API root. Overridable for GitHub Enterprise or tests.
    GITHUB_API_BASE = os.getenv("GITHUB_API_BASE", "https://api.github.com")

    # Only this origin may call /api/* via CORS.
    FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

    # Hard timeout (seconds) for outbound GitHub calls.
    REQUEST_TIMEOUT = int(os.getenv("REQUEST_TIMEOUT", "10"))
