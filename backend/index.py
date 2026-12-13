"""Entry point for Vercel: it looks for a top-level WSGI object named `app`."""
from app import create_app

app = create_app()
