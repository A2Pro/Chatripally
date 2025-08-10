from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_login import LoginManager
from flask_jwt_extended import JWTManager
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from flask_mail import Mail
from datetime import timedelta
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'your-secret-key-here')
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///chatripally.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'jwt-secret-key')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)
app.config['MAIL_SERVER'] = os.getenv('MAIL_SERVER', 'smtp.gmail.com')
app.config['MAIL_PORT'] = int(os.getenv('MAIL_PORT', '587'))
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = os.getenv('MAIL_USERNAME')
app.config['MAIL_PASSWORD'] = os.getenv('MAIL_PASSWORD')
app.config['OPENAI_API_KEY'] = os.getenv('OPENAI_API_KEY')
app.config['GOOGLE_MAPS_API_KEY'] = os.getenv('GOOGLE_MAPS_API_KEY')

# Initialize extensions
from models import db
db.init_app(app)
migrate = Migrate(app, db)
login_manager = LoginManager(app)
jwt = JWTManager(app)
bcrypt = Bcrypt(app)
cors = CORS(app, origins=["http://localhost:3000", "http://127.0.0.1:3000"], supports_credentials=True)
mail = Mail(app)

login_manager.login_view = 'auth.login'
login_manager.login_message = 'Please log in to access this page.'

# Import models
from models import User, MedicalProfile, ScreeningTest, Specialist, Appointment, Article, SupportGroup, Message
from routes.auth import auth_bp
from routes.profile import profile_bp
from routes.screening import screening_bp
from routes.specialists import specialists_bp
from routes.appointments import appointments_bp
from routes.resources import resources_bp
from routes.communication import communication_bp
from routes.support_groups import support_groups_bp

app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(profile_bp, url_prefix='/api/profile')
app.register_blueprint(screening_bp, url_prefix='/api/screening')
app.register_blueprint(specialists_bp, url_prefix='/api/specialists')
app.register_blueprint(appointments_bp, url_prefix='/api/appointments')
app.register_blueprint(resources_bp, url_prefix='/api/resources')
app.register_blueprint(communication_bp, url_prefix='/api/communication')
app.register_blueprint(support_groups_bp, url_prefix='/api/support-groups')

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'message': 'Chatripally API is running'})

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, host='0.0.0.0', port=5000)