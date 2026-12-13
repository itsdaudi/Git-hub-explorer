from flask import Flask

import index  # the file Vercel loads


def test_vercel_entrypoint_exposes_a_flask_app():
    assert isinstance(index.app, Flask)


def test_entrypoint_serves_the_api():
    resp = index.app.test_client().get("/api/health")
    assert resp.status_code == 200
