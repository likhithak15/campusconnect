"""Main entry point for the CampusConnect Flask REST API."""

from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from models import db
from routes.admin import admin_bp
from routes.auth import auth_bp
from routes.events import events_bp
from routes.registrations import registrations_bp


def create_app() -> Flask:
    """Create and configure the Flask application instance."""
    app = Flask(__name__)
    app.config.from_object(Config)

    # Initialize SQLAlchemy with the app
    db.init_app(app)

    # Enable CORS so the Vite/React frontend can call these API endpoints
    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    # Register modular API blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(events_bp)
    app.register_blueprint(registrations_bp)
    app.register_blueprint(admin_bp)

    # Ensure database tables exist on first launch
    with app.app_context():
        db.create_all()

    @app.get("/api/health")
    def health_check():
        """Simple health endpoint to verify the API is running."""
        return jsonify({
            "status": "ok",
            "service": "CampusConnect API",
        }), 200

    # Clean JSON error handlers (prevents HTML error pages in API responses)
    @app.errorhandler(404)
    def handle_not_found(_error):
        return jsonify({"error": "The requested resource was not found."}), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(_error):
        return jsonify({"error": "HTTP method not allowed on this endpoint."}), 405

    @app.errorhandler(500)
    def handle_internal_error(_error):
        db.session.rollback()
        return jsonify({"error": "An unexpected server error occurred."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
