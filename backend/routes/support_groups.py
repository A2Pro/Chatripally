from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, SupportGroup, SupportGroupMember, GroupMessage, GroupRide, RideParticipant, db
from datetime import datetime
import json

support_groups_bp = Blueprint('support_groups', __name__)

@support_groups_bp.route('/', methods=['GET'])
@jwt_required()
def get_support_groups():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get query parameters
        cancer_type = request.args.get('cancer_type')
        cancer_stage = request.args.get('cancer_stage')
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 20))
        
        # Build query for public groups
        query = SupportGroup.query.filter_by(is_private=False)
        
        # Filter by cancer type if specified
        if cancer_type:
            query = query.filter_by(cancer_type=cancer_type)
        
        # Filter by cancer stage if specified
        if cancer_stage:
            query = query.filter_by(cancer_stage=cancer_stage)
        
        # Order by creation date
        query = query.order_by(SupportGroup.created_at.desc())
        
        # Paginate
        groups = query.paginate(
            page=page,
            per_page=per_page,
            error_out=False
        )
        
        # Check which groups user is already a member of
        user_memberships = {m.group_id for m in user.support_group_memberships}
        
        groups_data = []
        for group in groups.items:
            group_dict = group.to_dict()
            group_dict['is_member'] = group.id in user_memberships
            groups_data.append(group_dict)
        
        return jsonify({
            'support_groups': groups_data,
            'total': groups.total,
            'pages': groups.pages,
            'current_page': page,
            'has_next': groups.has_next,
            'has_prev': groups.has_prev
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch support groups: {str(e)}'}), 500

@support_groups_bp.route('/my-groups', methods=['GET'])
@jwt_required()
def get_my_support_groups():
    try:
        current_user_id = get_jwt_identity()
        
        # Get user's group memberships
        memberships = SupportGroupMember.query.filter_by(user_id=current_user_id).all()
        
        my_groups = []
        for membership in memberships:
            group_dict = membership.group.to_dict()
            group_dict['role'] = membership.role
            group_dict['joined_at'] = membership.joined_at.isoformat()
            my_groups.append(group_dict)
        
        return jsonify({
            'my_groups': my_groups,
            'total_groups': len(my_groups)
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch user groups: {str(e)}'}), 500

@support_groups_bp.route('/create', methods=['POST'])
@jwt_required()
def create_support_group():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        
        if not data or not data.get('name'):
            return jsonify({'error': 'Group name is required'}), 400
        
        # Create support group
        support_group = SupportGroup(
            name=data['name'],
            description=data.get('description', ''),
            cancer_type=data.get('cancer_type'),
            cancer_stage=data.get('cancer_stage'),
            is_private=data.get('is_private', False),
            max_members=data.get('max_members', 50),
            created_by=current_user_id
        )
        
        db.session.add(support_group)
        db.session.flush()  # Get the group ID
        
        # Add creator as admin member
        membership = SupportGroupMember(
            user_id=current_user_id,
            group_id=support_group.id,
            role='admin'
        )
        
        db.session.add(membership)
        db.session.commit()
        
        return jsonify({
            'message': 'Support group created successfully',
            'support_group': support_group.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to create support group: {str(e)}'}), 500

@support_groups_bp.route('/<int:group_id>/join', methods=['POST'])
@jwt_required()
def join_support_group(group_id):
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Check if group exists
        support_group = SupportGroup.query.get(group_id)
        if not support_group:
            return jsonify({'error': 'Support group not found'}), 404
        
        # Check if user is already a member
        existing_membership = SupportGroupMember.query.filter_by(
            user_id=current_user_id,
            group_id=group_id
        ).first()
        
        if existing_membership:
            return jsonify({'error': 'Already a member of this group'}), 409
        
        # Check if group is full
        current_members = SupportGroupMember.query.filter_by(group_id=group_id).count()
        if current_members >= support_group.max_members:
            return jsonify({'error': 'Support group is full'}), 400
        
        # Add user to group
        membership = SupportGroupMember(
            user_id=current_user_id,
            group_id=group_id,
            role='member'
        )
        
        db.session.add(membership)
        db.session.commit()
        
        return jsonify({
            'message': 'Successfully joined support group',
            'group': support_group.to_dict(),
            'role': 'member'
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to join support group: {str(e)}'}), 500

@support_groups_bp.route('/<int:group_id>/leave', methods=['POST'])
@jwt_required()
def leave_support_group(group_id):
    try:
        current_user_id = get_jwt_identity()
        
        # Find membership
        membership = SupportGroupMember.query.filter_by(
            user_id=current_user_id,
            group_id=group_id
        ).first()
        
        if not membership:
            return jsonify({'error': 'Not a member of this group'}), 404
        
        # Check if user is the only admin
        if membership.role == 'admin':
            admin_count = SupportGroupMember.query.filter_by(
                group_id=group_id,
                role='admin'
            ).count()
            
            if admin_count == 1:
                total_members = SupportGroupMember.query.filter_by(group_id=group_id).count()
                if total_members > 1:
                    return jsonify({'error': 'Cannot leave group as the only admin. Transfer admin role first.'}), 400
        
        db.session.delete(membership)
        db.session.commit()
        
        return jsonify({'message': 'Successfully left support group'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to leave support group: {str(e)}'}), 500

@support_groups_bp.route('/<int:group_id>/messages', methods=['GET'])
@jwt_required()
def get_group_messages(group_id):
    try:
        current_user_id = get_jwt_identity()
        
        # Verify user is a member of the group
        membership = SupportGroupMember.query.filter_by(
            user_id=current_user_id,
            group_id=group_id
        ).first()
        
        if not membership:
            return jsonify({'error': 'Not a member of this group'}), 403
        
        # Get pagination parameters
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 50))
        
        # Get group messages
        messages = GroupMessage.query.filter_by(group_id=group_id)\
                                   .order_by(GroupMessage.created_at.desc())\
                                   .paginate(
                                       page=page,
                                       per_page=per_page,
                                       error_out=False
                                   )
        
        return jsonify({
            'messages': [msg.to_dict() for msg in messages.items],
            'group_id': group_id,
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total': messages.total,
                'pages': messages.pages,
                'has_next': messages.has_next,
                'has_prev': messages.has_prev
            }
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch group messages: {str(e)}'}), 500

@support_groups_bp.route('/<int:group_id>/messages', methods=['POST'])
@jwt_required()
def send_group_message(group_id):
    try:
        current_user_id = get_jwt_identity()
        
        # Verify user is a member of the group
        membership = SupportGroupMember.query.filter_by(
            user_id=current_user_id,
            group_id=group_id
        ).first()
        
        if not membership:
            return jsonify({'error': 'Not a member of this group'}), 403
        
        data = request.get_json()
        
        if not data or not data.get('content'):
            return jsonify({'error': 'Message content is required'}), 400
        
        # Create group message
        message = GroupMessage(
            group_id=group_id,
            sender_id=current_user_id,
            content=data['content'],
            message_type=data.get('message_type', 'text')
        )
        
        db.session.add(message)
        db.session.commit()
        
        return jsonify({
            'message': 'Message sent successfully',
            'message_data': message.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to send group message: {str(e)}'}), 500

@support_groups_bp.route('/<int:group_id>/members', methods=['GET'])
@jwt_required()
def get_group_members(group_id):
    try:
        current_user_id = get_jwt_identity()
        
        # Verify user is a member of the group
        membership = SupportGroupMember.query.filter_by(
            user_id=current_user_id,
            group_id=group_id
        ).first()
        
        if not membership:
            return jsonify({'error': 'Not a member of this group'}), 403
        
        # Get group members
        members = db.session.query(SupportGroupMember, User)\
                           .join(User, SupportGroupMember.user_id == User.id)\
                           .filter(SupportGroupMember.group_id == group_id)\
                           .all()
        
        members_data = []
        for member, user in members:
            members_data.append({
                'user_id': user.id,
                'name': f"{user.first_name} {user.last_name}",
                'role': member.role,
                'joined_at': member.joined_at.isoformat(),
                'is_current_user': user.id == current_user_id
            })
        
        return jsonify({
            'members': members_data,
            'total_members': len(members_data),
            'group_id': group_id
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch group members: {str(e)}'}), 500

@support_groups_bp.route('/rides/global', methods=['GET'])
@jwt_required()
def get_global_rides():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # This would typically integrate with a ride-sharing system
        # For now, we'll return sample ride opportunities
        
        sample_rides = [
            {
                'id': 'ride_1',
                'destination': 'City Cancer Center',
                'date': '2024-01-20',
                'time': '09:00',
                'driver': 'Sarah M.',
                'available_seats': 2,
                'distance_from_user': '5 miles',
                'support_group': 'Breast Cancer Warriors',
                'notes': 'Morning appointment, returning around 2 PM'
            },
            {
                'id': 'ride_2',
                'destination': 'Memorial Hospital - Oncology',
                'date': '2024-01-22',
                'time': '14:30',
                'driver': 'John D.',
                'available_seats': 1,
                'distance_from_user': '8 miles',
                'support_group': 'Hope Circle',
                'notes': 'Chemotherapy session'
            }
        ]
        
        return jsonify({
            'available_rides': sample_rides,
            'user_location': f"{user.city}, {user.state}" if user.city and user.state else None,
            'note': 'Ride sharing is organized through support groups for treatment appointments'
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch group rides: {str(e)}'}), 500

@support_groups_bp.route('/rides/request', methods=['POST'])
@jwt_required()
def request_ride():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        
        required_fields = ['destination', 'date', 'time']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        ride_request = {
            'id': f"ride_request_{current_user_id}_{int(datetime.utcnow().timestamp())}",
            'requester_id': current_user_id,
            'requester_name': f"{user.first_name} {user.last_name}",
            'destination': data['destination'],
            'date': data['date'],
            'time': data['time'],
            'pickup_location': data.get('pickup_location', user.address),
            'notes': data.get('notes', ''),
            'status': 'pending',
            'created_at': datetime.utcnow().isoformat()
        }
        
        # In a real implementation, this would:
        # 1. Notify members of user's support groups
        # 2. Store the request in a database
        # 3. Send notifications to potential drivers
        
        return jsonify({
            'message': 'Ride request submitted successfully',
            'request_id': ride_request['id'],
            'ride_request': ride_request
        }), 201
    
    except Exception as e:
        return jsonify({'error': f'Failed to request ride: {str(e)}'}), 500

@support_groups_bp.route('/<int:group_id>/rides', methods=['GET'])
@jwt_required()
def get_group_rides(group_id):
    try:
        current_user_id = get_jwt_identity()
        
        # Verify user is a member of the group
        membership = SupportGroupMember.query.filter_by(
            user_id=current_user_id,
            group_id=group_id
        ).first()
        
        if not membership:
            return jsonify({'error': 'Not a member of this group'}), 403
        
        # Get group rides
        rides = GroupRide.query.filter_by(group_id=group_id, status='active')\
                             .order_by(GroupRide.ride_date.asc()).all()
        
        return jsonify({
            'rides': [ride.to_dict() for ride in rides],
            'group_id': group_id,
            'total_rides': len(rides)
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch group rides: {str(e)}'}), 500

@support_groups_bp.route('/<int:group_id>/rides', methods=['POST'])
@jwt_required()
def create_group_ride(group_id):
    try:
        current_user_id = get_jwt_identity()
        
        # Verify user is a member of the group
        membership = SupportGroupMember.query.filter_by(
            user_id=current_user_id,
            group_id=group_id
        ).first()
        
        if not membership:
            return jsonify({'error': 'Not a member of this group'}), 403
        
        data = request.get_json()
        
        required_fields = ['destination', 'ride_date', 'total_seats']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        # Parse ride date
        try:
            ride_date = datetime.fromisoformat(data['ride_date'].replace('Z', '+00:00'))
        except ValueError:
            return jsonify({'error': 'Invalid ride_date format'}), 400
        
        # Create ride
        ride = GroupRide(
            group_id=group_id,
            driver_id=current_user_id,
            destination=data['destination'],
            ride_date=ride_date,
            total_seats=int(data['total_seats']),
            notes=data.get('notes', '')
        )
        
        db.session.add(ride)
        db.session.flush()  # Get the ride ID
        
        # Add driver as participant
        driver_participant = RideParticipant(
            ride_id=ride.id,
            user_id=current_user_id,
            role='driver'
        )
        
        db.session.add(driver_participant)
        db.session.commit()
        
        return jsonify({
            'message': 'Ride created successfully',
            'ride': ride.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to create ride: {str(e)}'}), 500

@support_groups_bp.route('/<int:group_id>/rides/<int:ride_id>/join', methods=['POST'])
@jwt_required()
def join_group_ride(group_id, ride_id):
    try:
        current_user_id = get_jwt_identity()
        
        # Verify user is a member of the group
        membership = SupportGroupMember.query.filter_by(
            user_id=current_user_id,
            group_id=group_id
        ).first()
        
        if not membership:
            return jsonify({'error': 'Not a member of this group'}), 403
        
        # Get the ride
        ride = GroupRide.query.filter_by(id=ride_id, group_id=group_id, status='active').first()
        if not ride:
            return jsonify({'error': 'Ride not found or not available'}), 404
        
        # Check if user is already a participant
        existing_participant = RideParticipant.query.filter_by(
            ride_id=ride_id,
            user_id=current_user_id
        ).first()
        
        if existing_participant:
            return jsonify({'error': 'Already joined this ride'}), 409
        
        # Check if ride is full
        if ride.available_seats <= 0:
            return jsonify({'error': 'Ride is full'}), 400
        
        # Add user as passenger
        participant = RideParticipant(
            ride_id=ride_id,
            user_id=current_user_id,
            role='passenger'
        )
        
        db.session.add(participant)
        db.session.commit()
        
        return jsonify({
            'message': 'Successfully joined the ride',
            'ride': ride.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to join ride: {str(e)}'}), 500

@support_groups_bp.route('/<int:group_id>/rides/<int:ride_id>/leave', methods=['POST'])
@jwt_required()
def leave_group_ride(group_id, ride_id):
    try:
        current_user_id = get_jwt_identity()
        
        # Verify user is a member of the group
        membership = SupportGroupMember.query.filter_by(
            user_id=current_user_id,
            group_id=group_id
        ).first()
        
        if not membership:
            return jsonify({'error': 'Not a member of this group'}), 403
        
        # Get the ride
        ride = GroupRide.query.filter_by(id=ride_id, group_id=group_id).first()
        if not ride:
            return jsonify({'error': 'Ride not found'}), 404
        
        # Find user's participation
        participant = RideParticipant.query.filter_by(
            ride_id=ride_id,
            user_id=current_user_id
        ).first()
        
        if not participant:
            return jsonify({'error': 'Not a participant in this ride'}), 404
        
        # Don't allow driver to leave if there are passengers
        if participant.role == 'driver' and ride.participants.count() > 1:
            return jsonify({'error': 'Cannot leave ride as driver while passengers are joined. Cancel the ride instead.'}), 400
        
        # Remove participation
        db.session.delete(participant)
        
        # If driver leaves and no passengers, cancel the ride
        if participant.role == 'driver':
            ride.status = 'cancelled'
        
        db.session.commit()
        
        return jsonify({
            'message': 'Successfully left the ride',
            'ride': ride.to_dict() if ride.status == 'active' else None
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to leave ride: {str(e)}'}), 500