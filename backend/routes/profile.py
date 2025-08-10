from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, MedicalProfile, db
from datetime import datetime
import json

profile_bp = Blueprint('profile', __name__)

@profile_bp.route('/me', methods=['GET'])
@jwt_required()
def get_profile():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        profile_data = user.to_dict()
        if user.medical_profile:
            profile_data['medical_profile'] = user.medical_profile.to_dict()
        
        return jsonify(profile_data), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch profile: {str(e)}'}), 500

@profile_bp.route('/update', methods=['PUT'])
@jwt_required()
def update_profile():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        updatable_fields = ['first_name', 'last_name', 'phone', 'address', 'city', 'state', 'zip_code']
        
        for field in updatable_fields:
            if field in data:
                setattr(user, field, data[field])
        
        if 'date_of_birth' in data and data['date_of_birth']:
            user.date_of_birth = datetime.strptime(data['date_of_birth'], '%Y-%m-%d').date()
        
        user.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'Profile updated successfully',
            'user': user.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Profile update failed: {str(e)}'}), 500

@profile_bp.route('/medical', methods=['GET'])
@jwt_required()
def get_medical_profile():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        if not user.medical_profile:
            return jsonify({'message': 'No medical profile found'}), 404
        
        return jsonify(user.medical_profile.to_dict()), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch medical profile: {str(e)}'}), 500

@profile_bp.route('/medical', methods=['POST', 'PUT'])
@jwt_required()
def create_or_update_medical_profile():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        medical_profile = user.medical_profile
        is_new = False
        
        if not medical_profile:
            medical_profile = MedicalProfile(user_id=current_user_id)
            is_new = True
        
        updatable_fields = [
            'cancer_type', 'cancer_stage', 'treatment_history', 
            'medications', 'allergies', 'family_history', 'risk_factors'
        ]
        
        for field in updatable_fields:
            if field in data:
                setattr(medical_profile, field, data[field])
        
        if 'diagnosis_date' in data and data['diagnosis_date']:
            medical_profile.diagnosis_date = datetime.strptime(data['diagnosis_date'], '%Y-%m-%d').date()
        
        if 'medical_records' in data:
            medical_profile.medical_records = json.dumps(data['medical_records'])
        
        medical_profile.updated_at = datetime.utcnow()
        
        if is_new:
            db.session.add(medical_profile)
        
        db.session.commit()
        
        return jsonify({
            'message': 'Medical profile saved successfully',
            'medical_profile': medical_profile.to_dict()
        }), 201 if is_new else 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Medical profile update failed: {str(e)}'}), 500

@profile_bp.route('/medical/records', methods=['POST'])
@jwt_required()
def add_medical_record():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        if not user.medical_profile:
            return jsonify({'error': 'No medical profile found'}), 404
        
        data = request.get_json()
        
        if not data or not data.get('record_type') or not data.get('file_path'):
            return jsonify({'error': 'Record type and file path are required'}), 400
        
        existing_records = json.loads(user.medical_profile.medical_records) if user.medical_profile.medical_records else []
        
        new_record = {
            'id': len(existing_records) + 1,
            'type': data['record_type'],
            'file_path': data['file_path'],
            'description': data.get('description', ''),
            'date_added': datetime.utcnow().isoformat()
        }
        
        existing_records.append(new_record)
        user.medical_profile.medical_records = json.dumps(existing_records)
        user.medical_profile.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'Medical record added successfully',
            'record': new_record
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to add medical record: {str(e)}'}), 500

@profile_bp.route('/medical/records/<int:record_id>', methods=['DELETE'])
@jwt_required()
def delete_medical_record(record_id):
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user or not user.medical_profile:
            return jsonify({'error': 'User or medical profile not found'}), 404
        
        existing_records = json.loads(user.medical_profile.medical_records) if user.medical_profile.medical_records else []
        
        updated_records = [record for record in existing_records if record.get('id') != record_id]
        
        if len(updated_records) == len(existing_records):
            return jsonify({'error': 'Medical record not found'}), 404
        
        user.medical_profile.medical_records = json.dumps(updated_records)
        user.medical_profile.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({'message': 'Medical record deleted successfully'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to delete medical record: {str(e)}'}), 500