from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, Specialist, Appointment, db
from datetime import datetime, timedelta
import json

appointments_bp = Blueprint('appointments', __name__)

@appointments_bp.route('/book', methods=['POST'])
@jwt_required()
def book_appointment():
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        
        required_fields = ['specialist_id', 'appointment_date', 'appointment_type']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        # Verify specialist exists
        specialist = Specialist.query.get(data['specialist_id'])
        if not specialist:
            return jsonify({'error': 'Specialist not found'}), 404
        
        if not specialist.accepts_new_patients:
            return jsonify({'error': 'Specialist is not accepting new patients'}), 400
        
        # Parse appointment date
        try:
            appointment_date = datetime.fromisoformat(data['appointment_date'].replace('Z', '+00:00'))
        except ValueError:
            return jsonify({'error': 'Invalid appointment date format'}), 400
        
        # Check if appointment is in the future
        if appointment_date <= datetime.utcnow():
            return jsonify({'error': 'Appointment must be scheduled for a future date'}), 400
        
        # Check for conflicts (simplified - in reality you'd check specialist availability)
        existing_appointment = Appointment.query.filter_by(
            user_id=current_user_id,
            specialist_id=data['specialist_id'],
            appointment_date=appointment_date,
            status='scheduled'
        ).first()
        
        if existing_appointment:
            return jsonify({'error': 'You already have an appointment at this time'}), 409
        
        # Create appointment
        appointment = Appointment(
            user_id=current_user_id,
            specialist_id=data['specialist_id'],
            appointment_date=appointment_date,
            appointment_type=data['appointment_type'],
            notes=data.get('notes', ''),
            urgency_level=data.get('urgency_level', 'normal'),
            status='scheduled'
        )
        
        db.session.add(appointment)
        db.session.commit()
        
        return jsonify({
            'message': 'Appointment booked successfully',
            'appointment': appointment.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Appointment booking failed: {str(e)}'}), 500

@appointments_bp.route('/my-appointments', methods=['GET'])
@jwt_required()
def get_my_appointments():
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get query parameters
        status = request.args.get('status')  # 'scheduled', 'confirmed', 'completed', 'cancelled'
        limit = int(request.args.get('limit', 50))
        page = int(request.args.get('page', 1))
        
        # Build query
        query = Appointment.query.filter_by(user_id=current_user_id)
        
        if status:
            query = query.filter_by(status=status)
        
        # Order by appointment date
        query = query.order_by(Appointment.appointment_date.desc())
        
        # Paginate
        appointments = query.paginate(
            page=page,
            per_page=limit,
            error_out=False
        )
        
        return jsonify({
            'appointments': [apt.to_dict() for apt in appointments.items],
            'total': appointments.total,
            'pages': appointments.pages,
            'current_page': page,
            'has_next': appointments.has_next,
            'has_prev': appointments.has_prev
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch appointments: {str(e)}'}), 500

@appointments_bp.route('/<int:appointment_id>', methods=['GET'])
@jwt_required()
def get_appointment_details(appointment_id):
    try:
        current_user_id = int(get_jwt_identity())
        
        appointment = Appointment.query.filter_by(
            id=appointment_id,
            user_id=current_user_id
        ).first()
        
        if not appointment:
            return jsonify({'error': 'Appointment not found'}), 404
        
        return jsonify(appointment.to_dict()), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch appointment details: {str(e)}'}), 500

@appointments_bp.route('/<int:appointment_id>/update', methods=['PUT'])
@jwt_required()
def update_appointment(appointment_id):
    try:
        current_user_id = int(get_jwt_identity())
        
        appointment = Appointment.query.filter_by(
            id=appointment_id,
            user_id=current_user_id
        ).first()
        
        if not appointment:
            return jsonify({'error': 'Appointment not found'}), 404
        
        # Only allow updates to scheduled or confirmed appointments
        if appointment.status in ['completed', 'cancelled']:
            return jsonify({'error': 'Cannot update completed or cancelled appointments'}), 400
        
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Update allowed fields
        updatable_fields = ['appointment_date', 'appointment_type', 'notes', 'urgency_level']
        
        for field in updatable_fields:
            if field in data:
                if field == 'appointment_date':
                    try:
                        new_date = datetime.fromisoformat(data[field].replace('Z', '+00:00'))
                        if new_date <= datetime.utcnow():
                            return jsonify({'error': 'Appointment must be scheduled for a future date'}), 400
                        appointment.appointment_date = new_date
                    except ValueError:
                        return jsonify({'error': 'Invalid appointment date format'}), 400
                else:
                    setattr(appointment, field, data[field])
        
        appointment.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'Appointment updated successfully',
            'appointment': appointment.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Appointment update failed: {str(e)}'}), 500

@appointments_bp.route('/<int:appointment_id>/cancel', methods=['POST'])
@jwt_required()
def cancel_appointment(appointment_id):
    try:
        current_user_id = int(get_jwt_identity())
        
        appointment = Appointment.query.filter_by(
            id=appointment_id,
            user_id=current_user_id
        ).first()
        
        if not appointment:
            return jsonify({'error': 'Appointment not found'}), 404
        
        if appointment.status in ['completed', 'cancelled']:
            return jsonify({'error': 'Appointment is already completed or cancelled'}), 400
        
        data = request.get_json()
        cancellation_reason = data.get('reason', '') if data else ''
        
        appointment.status = 'cancelled'
        appointment.notes = f"{appointment.notes}\n\nCancelled: {cancellation_reason}".strip()
        appointment.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'Appointment cancelled successfully',
            'appointment': appointment.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Appointment cancellation failed: {str(e)}'}), 500

@appointments_bp.route('/<int:appointment_id>/reschedule', methods=['POST'])
@jwt_required()
def reschedule_appointment(appointment_id):
    try:
        current_user_id = int(get_jwt_identity())
        
        appointment = Appointment.query.filter_by(
            id=appointment_id,
            user_id=current_user_id
        ).first()
        
        if not appointment:
            return jsonify({'error': 'Appointment not found'}), 404
        
        if appointment.status in ['completed', 'cancelled']:
            return jsonify({'error': 'Cannot reschedule completed or cancelled appointments'}), 400
        
        data = request.get_json()
        
        if not data or not data.get('new_date'):
            return jsonify({'error': 'New appointment date is required'}), 400
        
        try:
            new_date = datetime.fromisoformat(data['new_date'].replace('Z', '+00:00'))
        except ValueError:
            return jsonify({'error': 'Invalid date format'}), 400
        
        if new_date <= datetime.utcnow():
            return jsonify({'error': 'New appointment date must be in the future'}), 400
        
        old_date = appointment.appointment_date
        appointment.appointment_date = new_date
        appointment.notes = f"{appointment.notes}\n\nRescheduled from {old_date} to {new_date}".strip()
        appointment.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'Appointment rescheduled successfully',
            'appointment': appointment.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Appointment rescheduling failed: {str(e)}'}), 500

@appointments_bp.route('/available-slots/<int:specialist_id>', methods=['GET'])
@jwt_required()
def get_available_slots(specialist_id):
    try:
        specialist = Specialist.query.get(specialist_id)
        
        if not specialist:
            return jsonify({'error': 'Specialist not found'}), 404
        
        # Get date range from query parameters
        start_date_str = request.args.get('start_date')
        end_date_str = request.args.get('end_date')
        
        if not start_date_str or not end_date_str:
            # Default to next 30 days
            start_date = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
            end_date = start_date + timedelta(days=30)
        else:
            try:
                start_date = datetime.fromisoformat(start_date_str)
                end_date = datetime.fromisoformat(end_date_str)
            except ValueError:
                return jsonify({'error': 'Invalid date format'}), 400
        
        # Get existing appointments for this specialist in the date range
        existing_appointments = Appointment.query.filter(
            Appointment.specialist_id == specialist_id,
            Appointment.appointment_date.between(start_date, end_date),
            Appointment.status.in_(['scheduled', 'confirmed'])
        ).all()
        
        booked_slots = [apt.appointment_date for apt in existing_appointments]
        
        # Generate available slots (simplified - assumes 9 AM to 5 PM, hourly slots)
        available_slots = []
        current_date = start_date
        
        while current_date <= end_date:
            # Skip weekends (simplified)
            if current_date.weekday() < 5:  # Monday = 0, Friday = 4
                for hour in range(9, 17):  # 9 AM to 5 PM
                    slot_time = current_date.replace(hour=hour, minute=0, second=0, microsecond=0)
                    
                    # Check if slot is not already booked
                    if slot_time not in booked_slots and slot_time > datetime.utcnow():
                        available_slots.append({
                            'datetime': slot_time.isoformat(),
                            'date': slot_time.strftime('%Y-%m-%d'),
                            'time': slot_time.strftime('%H:%M'),
                            'available': True
                        })
            
            current_date += timedelta(days=1)
        
        return jsonify({
            'specialist_id': specialist_id,
            'specialist_name': specialist.name,
            'available_slots': available_slots[:50],  # Limit to first 50 slots
            'date_range': {
                'start': start_date.isoformat(),
                'end': end_date.isoformat()
            }
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch available slots: {str(e)}'}), 500

@appointments_bp.route('/upcoming', methods=['GET'])
@jwt_required()
def get_upcoming_appointments():
    try:
        current_user_id = int(get_jwt_identity())
        
        # Get appointments in next 30 days
        end_date = datetime.utcnow() + timedelta(days=30)
        
        upcoming_appointments = Appointment.query.filter(
            Appointment.user_id == current_user_id,
            Appointment.appointment_date >= datetime.utcnow(),
            Appointment.appointment_date <= end_date,
            Appointment.status.in_(['scheduled', 'confirmed'])
        ).order_by(Appointment.appointment_date.asc()).limit(10).all()
        
        return jsonify({
            'upcoming_appointments': [apt.to_dict() for apt in upcoming_appointments],
            'count': len(upcoming_appointments)
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch upcoming appointments: {str(e)}'}), 500