from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException 
from app.routes.user_routes import user_bp       # user endpoints blueprint# Flask's own 4xx/5xx class
from app.utils.http_headers import add_response_headers
from config import Config


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # CORS restricted to the frontend origin only.
    # Dev runs frontend on :5173 and backend on :5000 — different origins.
    CORS(app, resources={r"/api/*": {"origins": app.config["FRONTEND_ORIGIN"],
                                     "methods": ["GET", "Options"],
                                     "allow_headers": ["Content-Type", "X-GitHub-Token"]}})
    app.register_blueprint(user_bp)
    app.after_request(add_response_headers)  # cache + security headers on every reply

    # Health route — the Phase 2 smoke test.
    @app.get("/api/health")
    def health():
        return jsonify({"ok": True, "message": "GitHub Explorer API is running"})

    # --- Error handlers --------------------------------------------------
    # Two handlers on purpose:
    #   HTTPException -> keeps its real status (404 unknown route, 405 wrong method)
    #   Exception     -> unknown bug -> 500 with a generic message, full trace to logs
    # A single @app.errorhandler(Exception) would also catch HTTPException and
    # turn genuine 404s into misleading 500s.

    @app.errorhandler(HTTPException)
    def handle_http(e):
        return jsonify({
            "ok": False, "status": e.code, "data": None,
            "error": e.description, "rate_limit": {},
        }), e.code

    @app.errorhandler(Exception)
    def handle_exception(e):
        app.logger.exception("Unhandled error")   # trace stays on the server
        return jsonify({
            "ok": False, "status": 500, "data": None,
            "error": "Internal server error.", "rate_limit": {},
        }), 500

    return app
