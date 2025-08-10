from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
import json

db = SQLAlchemy()

class User(UserMixin, db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    phone = db.Column(db.String(20))
    date_of_birth = db.Column(db.Date)
    address = db.Column(db.String(200))
    city = db.Column(db.String(50))
    state = db.Column(db.String(50))
    zip_code = db.Column(db.String(10))
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)
    email_verified = db.Column(db.Boolean, default=False)
    
    medical_profile = db.relationship('MedicalProfile', backref='user', uselist=False)
    screening_tests = db.relationship('ScreeningTest', backref='user', lazy='dynamic')
    appointments = db.relationship('Appointment', backref='user', lazy='dynamic')
    messages_sent = db.relationship('Message', foreign_keys='Message.sender_id', backref='sender', lazy='dynamic')
    messages_received = db.relationship('Message', foreign_keys='Message.recipient_id', backref='recipient', lazy='dynamic')
    support_group_memberships = db.relationship('SupportGroupMember', backref='user', lazy='dynamic')
    rides_created = db.relationship('GroupRide', foreign_keys='GroupRide.driver_id', backref='driver', lazy='dynamic')
    ride_participations = db.relationship('RideParticipant', backref='user', lazy='dynamic')
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'email': self.email,
            'first_name': self.first_name,
            'last_name': self.last_name,
            'phone': self.phone,
            'date_of_birth': self.date_of_birth.isoformat() if self.date_of_birth else None,
            'address': self.address,
            'city': self.city,
            'state': self.state,
            'zip_code': self.zip_code,
            'created_at': self.created_at.isoformat(),
            'email_verified': self.email_verified
        }

class MedicalProfile(db.Model):
    __tablename__ = 'medical_profiles'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    cancer_type = db.Column(db.String(100))
    cancer_stage = db.Column(db.String(20))
    diagnosis_date = db.Column(db.Date)
    treatment_history = db.Column(db.Text)
    medications = db.Column(db.Text)
    allergies = db.Column(db.Text)
    family_history = db.Column(db.Text)
    risk_factors = db.Column(db.Text)
    medical_records = db.Column(db.Text)  # JSON string of file paths/urls
    cancer_vector = db.Column(db.Text)  # JSON string of vector encoding
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def set_cancer_vector(self, vector):
        self.cancer_vector = json.dumps(vector.tolist() if hasattr(vector, 'tolist') else vector)
    
    def get_cancer_vector(self):
        return json.loads(self.cancer_vector) if self.cancer_vector else None
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'cancer_type': self.cancer_type,
            'cancer_stage': self.cancer_stage,
            'diagnosis_date': self.diagnosis_date.isoformat() if self.diagnosis_date else None,
            'treatment_history': self.treatment_history,
            'medications': self.medications,
            'allergies': self.allergies,
            'family_history': self.family_history,
            'risk_factors': self.risk_factors,
            'updated_at': self.updated_at.isoformat()
        }

class ScreeningTest(db.Model):
    __tablename__ = 'screening_tests'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    test_type = db.Column(db.String(50), nullable=False)  # 'questionnaire', 'lab_upload', 'image_upload'
    questions_answers = db.Column(db.Text)  # JSON string
    risk_score = db.Column(db.Float)
    risk_level = db.Column(db.String(20))  # 'low', 'medium', 'high'
    recommendations = db.Column(db.Text)
    uploaded_files = db.Column(db.Text)  # JSON string of file paths
    ai_analysis = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def set_questions_answers(self, qa_dict):
        self.questions_answers = json.dumps(qa_dict)
    
    def get_questions_answers(self):
        return json.loads(self.questions_answers) if self.questions_answers else {}
    
    def set_uploaded_files(self, files_list):
        self.uploaded_files = json.dumps(files_list)
    
    def get_uploaded_files(self):
        return json.loads(self.uploaded_files) if self.uploaded_files else []
    
    def to_dict(self):
        return {
            'id': self.id,
            'test_type': self.test_type,
            'risk_score': self.risk_score,
            'risk_level': self.risk_level,
            'recommendations': self.recommendations,
            'ai_analysis': self.ai_analysis,
            'created_at': self.created_at.isoformat(),
            'questions_answers': self.get_questions_answers(),
            'uploaded_files': self.get_uploaded_files()
        }

class Specialist(db.Model):
    __tablename__ = 'specialists'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    specialty = db.Column(db.String(100), nullable=False)
    hospital_affiliation = db.Column(db.String(200))
    address = db.Column(db.String(200), nullable=False)
    city = db.Column(db.String(50), nullable=False)
    state = db.Column(db.String(50), nullable=False)
    zip_code = db.Column(db.String(10))
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    phone = db.Column(db.String(20))
    email = db.Column(db.String(120))
    specialties_vector = db.Column(db.Text)  # JSON string of vector encoding
    rating = db.Column(db.Float, default=0.0)
    total_reviews = db.Column(db.Integer, default=0)
    accepts_new_patients = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    appointments = db.relationship('Appointment', backref='specialist', lazy='dynamic')
    
    def set_specialties_vector(self, vector):
        self.specialties_vector = json.dumps(vector.tolist() if hasattr(vector, 'tolist') else vector)
    
    def get_specialties_vector(self):
        return json.loads(self.specialties_vector) if self.specialties_vector else None
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'specialty': self.specialty,
            'hospital_affiliation': self.hospital_affiliation,
            'address': self.address,
            'city': self.city,
            'state': self.state,
            'zip_code': self.zip_code,
            'phone': self.phone,
            'email': self.email,
            'rating': self.rating,
            'total_reviews': self.total_reviews,
            'accepts_new_patients': self.accepts_new_patients
        }

class Appointment(db.Model):
    __tablename__ = 'appointments'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    specialist_id = db.Column(db.Integer, db.ForeignKey('specialists.id'), nullable=False)
    appointment_date = db.Column(db.DateTime, nullable=False)
    appointment_type = db.Column(db.String(50), nullable=False)  # 'consultation', 'follow_up', 'urgent'
    status = db.Column(db.String(20), default='scheduled')  # 'scheduled', 'confirmed', 'completed', 'cancelled'
    notes = db.Column(db.Text)
    urgency_level = db.Column(db.String(20), default='normal')  # 'normal', 'urgent', 'emergency'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'specialist_id': self.specialist_id,
            'appointment_date': self.appointment_date.isoformat(),
            'appointment_type': self.appointment_type,
            'status': self.status,
            'notes': self.notes,
            'urgency_level': self.urgency_level,
            'created_at': self.created_at.isoformat(),
            'specialist': self.specialist.to_dict() if self.specialist else None
        }

class Article(db.Model):
    __tablename__ = 'articles'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    content = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(50), nullable=False)  # 'general', 'diet', 'exercise', 'mental_health', 'treatment'
    cancer_types = db.Column(db.Text)  # JSON string of applicable cancer types
    cancer_stages = db.Column(db.Text)  # JSON string of applicable stages
    author = db.Column(db.String(100))
    featured_image = db.Column(db.String(200))
    is_published = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def get_cancer_types(self):
        return json.loads(self.cancer_types) if self.cancer_types else []
    
    def get_cancer_stages(self):
        return json.loads(self.cancer_stages) if self.cancer_stages else []
    
    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'content': self.content,
            'category': self.category,
            'cancer_types': self.get_cancer_types(),
            'cancer_stages': self.get_cancer_stages(),
            'author': self.author,
            'featured_image': self.featured_image,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }

class SupportGroup(db.Model):
    __tablename__ = 'support_groups'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    cancer_type = db.Column(db.String(100))
    cancer_stage = db.Column(db.String(20))
    is_private = db.Column(db.Boolean, default=False)
    max_members = db.Column(db.Integer, default=50)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    members = db.relationship('SupportGroupMember', backref='group', lazy='dynamic')
    messages = db.relationship('GroupMessage', backref='group', lazy='dynamic')
    rides = db.relationship('GroupRide', backref='group', lazy='dynamic')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'cancer_type': self.cancer_type,
            'cancer_stage': self.cancer_stage,
            'is_private': self.is_private,
            'max_members': self.max_members,
            'member_count': self.members.count(),
            'created_at': self.created_at.isoformat()
        }

class SupportGroupMember(db.Model):
    __tablename__ = 'support_group_members'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    group_id = db.Column(db.Integer, db.ForeignKey('support_groups.id'), nullable=False)
    role = db.Column(db.String(20), default='member')  # 'admin', 'moderator', 'member'
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)

class Message(db.Model):
    __tablename__ = 'messages'
    
    id = db.Column(db.Integer, primary_key=True)
    sender_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    recipient_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    content = db.Column(db.Text, nullable=False)
    message_type = db.Column(db.String(20), default='text')  # 'text', 'image', 'video_call_request'
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'sender_id': self.sender_id,
            'recipient_id': self.recipient_id,
            'content': self.content,
            'message_type': self.message_type,
            'is_read': self.is_read,
            'created_at': self.created_at.isoformat(),
            'sender': self.sender.to_dict() if self.sender else None
        }

class GroupMessage(db.Model):
    __tablename__ = 'group_messages'
    
    id = db.Column(db.Integer, primary_key=True)
    group_id = db.Column(db.Integer, db.ForeignKey('support_groups.id'), nullable=False)
    sender_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    content = db.Column(db.Text, nullable=False)
    message_type = db.Column(db.String(20), default='text')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    sender = db.relationship('User', backref='group_messages_sent')
    
    def to_dict(self):
        return {
            'id': self.id,
            'group_id': self.group_id,
            'sender_id': self.sender_id,
            'content': self.content,
            'message_type': self.message_type,
            'created_at': self.created_at.isoformat(),
            'sender': self.sender.to_dict() if self.sender else None
        }

class GroupRide(db.Model):
    __tablename__ = 'group_rides'
    
    id = db.Column(db.Integer, primary_key=True)
    group_id = db.Column(db.Integer, db.ForeignKey('support_groups.id'), nullable=False)
    driver_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    destination = db.Column(db.String(200), nullable=False)
    ride_date = db.Column(db.DateTime, nullable=False)
    total_seats = db.Column(db.Integer, nullable=False)
    notes = db.Column(db.Text)
    status = db.Column(db.String(20), default='active')  # 'active', 'completed', 'cancelled'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    participants = db.relationship('RideParticipant', backref='ride', lazy='dynamic', cascade='all, delete-orphan')
    
    @property
    def occupied_seats(self):
        return self.participants.count()
    
    @property
    def available_seats(self):
        return max(0, self.total_seats - self.occupied_seats)
    
    def to_dict(self):
        return {
            'id': self.id,
            'group_id': self.group_id,
            'driver_id': self.driver_id,
            'driver_name': f"{self.driver.first_name} {self.driver.last_name}" if self.driver else 'Unknown',
            'destination': self.destination,
            'ride_date': self.ride_date.isoformat(),
            'total_seats': self.total_seats,
            'occupied_seats': self.occupied_seats,
            'available_seats': self.available_seats,
            'notes': self.notes,
            'status': self.status,
            'created_at': self.created_at.isoformat(),
            'participants': [p.to_dict() for p in self.participants]
        }

class RideParticipant(db.Model):
    __tablename__ = 'ride_participants'
    
    id = db.Column(db.Integer, primary_key=True)
    ride_id = db.Column(db.Integer, db.ForeignKey('group_rides.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    role = db.Column(db.String(20), default='passenger')  # 'driver', 'passenger'
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'ride_id': self.ride_id,
            'user_id': self.user_id,
            'user_name': f"{self.user.first_name} {self.user.last_name}" if self.user else 'Unknown',
            'role': self.role,
            'joined_at': self.joined_at.isoformat()
        }