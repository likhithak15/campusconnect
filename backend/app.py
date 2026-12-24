"""Main entry point for the CampusConnect Multi-Club Flask REST API."""

import logging
import os
from flask import Flask, jsonify
from flask_cors import CORS
from sqlalchemy import event
from sqlalchemy.engine import Engine
from config import Config
from migrations import run_migrations
from models import db
from routes.admin import admin_bp
from routes.auth import auth_bp
from routes.club_admin import club_admin_bp
from routes.clubs import clubs_bp
from routes.events import events_bp
from routes.registrations import registrations_bp


def _configure_logging(app: Flask) -> None:
    """Configure structured application logging."""
    log_level = logging.DEBUG if app.config.get("DEBUG") else logging.INFO
    logging.basicConfig(
        level=log_level,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )
    app.logger.setLevel(log_level)


@event.listens_for(Engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record):
    """Ensure SQLite enforces foreign key constraints (CASCADE / SET NULL)."""
    module_name = dbapi_connection.__class__.__module__
    if "sqlite" in module_name:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def create_app() -> Flask:
    """Create and configure the Flask application instance."""
    app = Flask(__name__)
    app.config.from_object(Config)
    _configure_logging(app)

    # Warn if running SQLite on Render without an obvious persistent disk mount
    if app.config.get("IS_PRODUCTION") and app.config["SQLALCHEMY_DATABASE_URI"].startswith("sqlite:///"):
        db_uri = app.config["SQLALCHEMY_DATABASE_URI"]
        if "/var/data" not in db_uri and "/data" not in db_uri:
            app.logger.warning(
                "Running SQLite in production at %s. Render's default disk is ephemeral — "
                "use PostgreSQL or mount a Render Persistent Disk and point DATABASE_URL there.",
                db_uri,
            )

    db.init_app(app)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(clubs_bp)
    app.register_blueprint(events_bp)
    app.register_blueprint(registrations_bp)
    app.register_blueprint(club_admin_bp)
    app.register_blueprint(admin_bp)

    with app.app_context():
        run_migrations()

    @app.get("/api/health")
    def health_check():
        """Simple health endpoint to verify the API is running."""
        return jsonify({
            "status": "ok",
            "service": "CampusConnect Multi-Club API",
        }), 200

    @app.errorhandler(404)
    def handle_not_found(_error):
        return jsonify({"error": "The requested resource was not found."}), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(_error):
        return jsonify({"error": "HTTP method not allowed on this endpoint."}), 405

    @app.errorhandler(500)
    def handle_internal_error(error):
        db.session.rollback()
        app.logger.exception("Unhandled internal server error: %s", error)
        return jsonify({"error": "An unexpected server error occurred."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=Config.DEBUG)
