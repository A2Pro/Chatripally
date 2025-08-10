from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, Message, Specialist, db
from datetime import datetime
import json

communication_bp = Blueprint('communication', __name__)

@communication_bp.route('/messages/send', methods=['POST'])
@jwt_required()
def send_message():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        
        if not data or not data.get('recipient_id') or not data.get('content'):
            return jsonify({'error': 'Recipient ID and content are required'}), 400
        
        # Verify recipient exists
        recipient = User.query.get(data['recipient_id'])
        if not recipient:
            return jsonify({'error': 'Recipient not found'}), 404
        
        # Create message
        message = Message(
            sender_id=current_user_id,
            recipient_id=data['recipient_id'],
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
        return jsonify({'error': f'Failed to send message: {str(e)}'}), 500

@communication_bp.route('/messages/conversations', methods=['GET'])
@jwt_required()
def get_conversations():
    try:
        current_user_id = get_jwt_identity()
        
        # Get all unique conversation partners
        sent_to = db.session.query(Message.recipient_id).filter_by(sender_id=current_user_id).distinct()
        received_from = db.session.query(Message.sender_id).filter_by(recipient_id=current_user_id).distinct()
        
        conversation_user_ids = set()
        for result in sent_to:
            conversation_user_ids.add(result[0])
        for result in received_from:
            conversation_user_ids.add(result[0])
        
        conversations = []
        
        for user_id in conversation_user_ids:
            # Get the latest message in this conversation
            latest_message = Message.query.filter(
                ((Message.sender_id == current_user_id) & (Message.recipient_id == user_id)) |
                ((Message.sender_id == user_id) & (Message.recipient_id == current_user_id))
            ).order_by(Message.created_at.desc()).first()
            
            if latest_message:
                # Get unread count
                unread_count = Message.query.filter_by(
                    sender_id=user_id,
                    recipient_id=current_user_id,
                    is_read=False
                ).count()
                
                # Get conversation partner info
                partner = User.query.get(user_id)
                
                conversations.append({
                    'partner_id': user_id,
                    'partner_name': f"{partner.first_name} {partner.last_name}" if partner else "Unknown",
                    'partner_email': partner.email if partner else None,
                    'latest_message': {
                        'content': latest_message.content,
                        'timestamp': latest_message.created_at.isoformat(),
                        'sender_id': latest_message.sender_id,
                        'message_type': latest_message.message_type
                    },
                    'unread_count': unread_count
                })
        
        # Sort by latest message timestamp
        conversations.sort(key=lambda x: x['latest_message']['timestamp'], reverse=True)
        
        return jsonify({
            'conversations': conversations,
            'total_conversations': len(conversations)
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch conversations: {str(e)}'}), 500

@communication_bp.route('/messages/conversation/<int:partner_id>', methods=['GET'])
@jwt_required()
def get_conversation_messages(partner_id):
    try:
        current_user_id = get_jwt_identity()
        
        # Verify partner exists
        partner = User.query.get(partner_id)
        if not partner:
            return jsonify({'error': 'Conversation partner not found'}), 404
        
        # Get pagination parameters
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 50))
        
        # Get messages between current user and partner
        messages = Message.query.filter(
            ((Message.sender_id == current_user_id) & (Message.recipient_id == partner_id)) |
            ((Message.sender_id == partner_id) & (Message.recipient_id == current_user_id))
        ).order_by(Message.created_at.desc()).paginate(
            page=page,
            per_page=per_page,
            error_out=False
        )
        
        # Mark messages from partner as read
        unread_messages = Message.query.filter_by(
            sender_id=partner_id,
            recipient_id=current_user_id,
            is_read=False
        ).all()
        
        for msg in unread_messages:
            msg.is_read = True
        
        db.session.commit()
        
        return jsonify({
            'messages': [msg.to_dict() for msg in messages.items],
            'partner': {
                'id': partner.id,
                'name': f"{partner.first_name} {partner.last_name}",
                'email': partner.email
            },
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
        return jsonify({'error': f'Failed to fetch conversation: {str(e)}'}), 500

@communication_bp.route('/messages/<int:message_id>/read', methods=['POST'])
@jwt_required()
def mark_message_as_read(message_id):
    try:
        current_user_id = get_jwt_identity()
        
        message = Message.query.filter_by(
            id=message_id,
            recipient_id=current_user_id
        ).first()
        
        if not message:
            return jsonify({'error': 'Message not found'}), 404
        
        message.is_read = True
        db.session.commit()
        
        return jsonify({'message': 'Message marked as read'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to mark message as read: {str(e)}'}), 500

@communication_bp.route('/video-call/request', methods=['POST'])
@jwt_required()
def request_video_call():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        
        if not data or not data.get('recipient_id'):
            return jsonify({'error': 'Recipient ID is required'}), 400
        
        recipient = User.query.get(data['recipient_id'])
        if not recipient:
            return jsonify({'error': 'Recipient not found'}), 404
        
        # Create video call request message
        call_request = {
            'type': 'video_call_request',
            'call_id': f"call_{current_user_id}_{data['recipient_id']}_{int(datetime.utcnow().timestamp())}",
            'caller_name': f"{user.first_name} {user.last_name}",
            'urgency': data.get('urgency', 'normal'),
            'message': data.get('message', 'Would like to start a video call')
        }
        
        message = Message(
            sender_id=current_user_id,
            recipient_id=data['recipient_id'],
            content=json.dumps(call_request),
            message_type='video_call_request'
        )
        
        db.session.add(message)
        db.session.commit()
        
        return jsonify({
            'message': 'Video call request sent',
            'call_id': call_request['call_id'],
            'request_data': call_request
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to request video call: {str(e)}'}), 500

@communication_bp.route('/video-call/respond', methods=['POST'])
@jwt_required()
def respond_to_video_call():
    try:
        current_user_id = get_jwt_identity()
        
        data = request.get_json()
        
        if not data or not data.get('call_id') or not data.get('response'):
            return jsonify({'error': 'Call ID and response are required'}), 400
        
        response = data['response']  # 'accept' or 'decline'
        
        if response not in ['accept', 'decline']:
            return jsonify({'error': 'Response must be "accept" or "decline"'}), 400
        
        # In a real implementation, this would integrate with a video calling service
        # For now, we'll just create a response message
        
        call_response = {
            'type': 'video_call_response',
            'call_id': data['call_id'],
            'response': response,
            'message': data.get('message', f'Call {response}ed'),
            'room_url': f"https://call-room/{data['call_id']}" if response == 'accept' else None
        }
        
        return jsonify({
            'message': f'Video call {response}ed',
            'response_data': call_response
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to respond to video call: {str(e)}'}), 500

@communication_bp.route('/specialists/available', methods=['GET'])
@jwt_required()
def get_available_specialists():
    try:
        # This would typically integrate with specialist availability systems
        # For now, we'll return a list of specialists who are available for communication
        
        available_specialists = [
            {
                'id': 'specialist_1',
                'name': 'Dr. Sarah Johnson',
                'specialty': 'Medical Oncology',
                'availability': 'Available now',
                'response_time': '< 5 minutes',
                'rating': 4.8
            },
            {
                'id': 'specialist_2',
                'name': 'Dr. Michael Chen',
                'specialty': 'Radiation Oncology',
                'availability': 'Available now',
                'response_time': '< 10 minutes',
                'rating': 4.9
            },
            {
                'id': 'specialist_3',
                'name': 'Dr. Emily Rodriguez',
                'specialty': 'Surgical Oncology',
                'availability': 'Available in 15 minutes',
                'response_time': '< 15 minutes',
                'rating': 4.7
            }
        ]
        
        return jsonify({
            'available_specialists': available_specialists,
            'total_available': len(available_specialists),
            'note': '24/7 specialist communication is available for urgent medical questions'
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch available specialists: {str(e)}'}), 500

@communication_bp.route('/emergency-chat', methods=['POST'])
@jwt_required()
def start_emergency_chat():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        
        emergency_request = {
            'type': 'emergency_chat',
            'user_id': current_user_id,
            'user_name': f"{user.first_name} {user.last_name}",
            'urgency': data.get('urgency', 'high'),
            'symptoms': data.get('symptoms', ''),
            'message': data.get('message', ''),
            'location': {
                'latitude': user.latitude,
                'longitude': user.longitude,
                'address': user.address
            },
            'medical_history': user.medical_profile.to_dict() if user.medical_profile else {},
            'timestamp': datetime.utcnow().isoformat(),
            'chat_id': f"emergency_{current_user_id}_{int(datetime.utcnow().timestamp())}"
        }
        
        # In a real implementation, this would:
        # 1. Alert available emergency specialists
        # 2. Create a priority chat room
        # 3. Potentially trigger automated alerts to nearby hospitals
        
        return jsonify({
            'message': 'Emergency chat initiated',
            'chat_id': emergency_request['chat_id'],
            'estimated_response_time': '< 2 minutes',
            'emergency_data': emergency_request
        }), 201
    
    except Exception as e:
        return jsonify({'error': f'Failed to start emergency chat: {str(e)}'}), 500