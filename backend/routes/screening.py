from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, ScreeningTest, db
import openai
import json
from datetime import datetime

screening_bp = Blueprint('screening', __name__)

SCREENING_QUESTIONS = [
    {
        "id": 1,
        "question": "What is your age?",
        "type": "number",
        "required": True,
        "risk_weight": 0.1
    },
    {
        "id": 2,
        "question": "Do you have a family history of cancer?",
        "type": "radio",
        "options": ["Yes", "No", "Unknown"],
        "required": True,
        "risk_weight": 0.3
    },
    {
        "id": 3,
        "question": "Do you smoke or have you ever smoked?",
        "type": "radio",
        "options": ["Never", "Former smoker", "Current smoker"],
        "required": True,
        "risk_weight": 0.25
    },
    {
        "id": 4,
        "question": "How would you describe your alcohol consumption?",
        "type": "radio",
        "options": ["Never", "Rarely", "Moderate", "Heavy"],
        "required": True,
        "risk_weight": 0.15
    },
    {
        "id": 5,
        "question": "Have you experienced any of these symptoms? (Select all that apply)",
        "type": "checkbox",
        "options": [
            "Unexplained weight loss",
            "Persistent fatigue",
            "Changes in bowel habits",
            "Persistent cough",
            "Unusual bleeding",
            "Persistent pain",
            "Skin changes",
            "None of the above"
        ],
        "required": True,
        "risk_weight": 0.4
    },
    {
        "id": 6,
        "question": "How would you rate your overall health?",
        "type": "radio",
        "options": ["Excellent", "Good", "Fair", "Poor"],
        "required": True,
        "risk_weight": 0.1
    },
    {
        "id": 7,
        "question": "Do you have any existing medical conditions?",
        "type": "textarea",
        "required": False,
        "risk_weight": 0.2
    }
]

def calculate_risk_score(answers):
    total_score = 0
    max_possible_score = 0
    
    for question in SCREENING_QUESTIONS:
        q_id = str(question["id"])
        if q_id in answers:
            answer = answers[q_id]
            weight = question["risk_weight"]
            max_possible_score += weight
            
            if question["type"] == "number":
                age = int(answer) if answer else 0
                if age > 50:
                    total_score += weight * 0.8
                elif age > 40:
                    total_score += weight * 0.5
                elif age > 30:
                    total_score += weight * 0.2
            
            elif question["type"] == "radio":
                if q_id == "2":  # Family history
                    if answer == "Yes":
                        total_score += weight * 1.0
                    elif answer == "Unknown":
                        total_score += weight * 0.3
                
                elif q_id == "3":  # Smoking
                    if answer == "Current smoker":
                        total_score += weight * 1.0
                    elif answer == "Former smoker":
                        total_score += weight * 0.6
                
                elif q_id == "4":  # Alcohol
                    if answer == "Heavy":
                        total_score += weight * 1.0
                    elif answer == "Moderate":
                        total_score += weight * 0.5
                    elif answer == "Rarely":
                        total_score += weight * 0.1
                
                elif q_id == "6":  # Overall health
                    if answer == "Poor":
                        total_score += weight * 1.0
                    elif answer == "Fair":
                        total_score += weight * 0.6
                    elif answer == "Good":
                        total_score += weight * 0.2
            
            elif question["type"] == "checkbox":
                if q_id == "5":  # Symptoms
                    symptoms = answer if isinstance(answer, list) else [answer]
                    if "None of the above" not in symptoms:
                        symptom_score = min(len(symptoms) * 0.15, 1.0)
                        total_score += weight * symptom_score
            
            elif question["type"] == "textarea":
                if answer and len(answer.strip()) > 10:
                    total_score += weight * 0.3
    
    return (total_score / max_possible_score) * 100 if max_possible_score > 0 else 0

def get_risk_level(score):
    if score >= 70:
        return "high"
    elif score >= 40:
        return "medium"
    else:
        return "low"

def generate_recommendations(risk_level, answers):
    base_recommendations = [
        "Maintain a healthy diet rich in fruits and vegetables",
        "Exercise regularly (at least 150 minutes per week)",
        "Avoid tobacco and limit alcohol consumption",
        "Get regular check-ups with your healthcare provider"
    ]
    
    if risk_level == "high":
        base_recommendations.extend([
            "Schedule an immediate consultation with an oncologist",
            "Consider comprehensive cancer screening tests",
            "Discuss genetic testing with your doctor if family history is positive"
        ])
    elif risk_level == "medium":
        base_recommendations.extend([
            "Schedule routine cancer screening tests appropriate for your age",
            "Monitor any persistent symptoms closely",
            "Consider lifestyle modifications to reduce risk factors"
        ])
    else:
        base_recommendations.extend([
            "Continue with routine preventive care",
            "Stay vigilant for any new or changing symptoms"
        ])
    
    return base_recommendations

def get_ai_analysis(answers, risk_score, risk_level):
    try:
        from openai import OpenAI
        
        # Create client - will use OPENAI_API_KEY env var if api_key not specified
        client = OpenAI(api_key=current_app.config['OPENAI_API_KEY'])
        
        prompt = f"""
        Analyze the following cancer risk screening responses and provide a brief, professional analysis:
        
        Risk Score: {risk_score:.1f}%
        Risk Level: {risk_level}
        Answers: {json.dumps(answers, indent=2)}
        
        Please provide:
        1. A brief interpretation of the risk factors
        2. Key areas of concern (if any)
        3. General health recommendations
        
        Keep the response professional, non-diagnostic, and under 200 words.
        """
        
        # Make a chat completion request
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a healthcare AI assistant providing risk assessment interpretations. Provide a medical diagonsis relating to cancer, and give them what type of cancer they are most likely to have."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=250,
            temperature=0.3
        )
        
        # Get the text output
        return response.choices[0].message.content.strip()
    
    except Exception as e:
        current_app.logger.error(f"OpenAI API error: {str(e)}")
        return f"AI analysis unavailable: {str(e)}"

@screening_bp.route('/questions', methods=['GET'])
def get_screening_questions():
    return jsonify({
        'questions': SCREENING_QUESTIONS,
        'total_questions': len(SCREENING_QUESTIONS)
    }), 200

@screening_bp.route('/submit', methods=['POST'])
@jwt_required()
def submit_screening():
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        
        if not data or not data.get('answers'):
            return jsonify({'error': 'Screening answers are required'}), 400
        
        answers = data['answers']
        
        # Validate required answers
        for question in SCREENING_QUESTIONS:
            if question["required"] and str(question["id"]) not in answers:
                return jsonify({'error': f'Question {question["id"]} is required'}), 400
        
        # Calculate risk score
        risk_score = calculate_risk_score(answers)
        risk_level = get_risk_level(risk_score)
        recommendations = generate_recommendations(risk_level, answers)
        
        # Create screening test record
        screening_test = ScreeningTest(
            user_id=current_user_id,
            test_type='questionnaire',
            risk_score=risk_score,
            risk_level=risk_level,
            recommendations=json.dumps(recommendations)
        )
        
        screening_test.set_questions_answers(answers)
        
        # Get AI analysis (if API key is configured)
        if current_app.config.get('OPENAI_API_KEY'):
            try:
                ai_analysis = get_ai_analysis(answers, risk_score, risk_level)
                screening_test.ai_analysis = ai_analysis
            except Exception as e:
                screening_test.ai_analysis = f"AI analysis unavailable: {str(e)}"
        
        db.session.add(screening_test)
        db.session.commit()
        
        return jsonify({
            'message': 'Screening completed successfully',
            'screening_result': screening_test.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Screening submission failed: {str(e)}'}), 500

@screening_bp.route('/history', methods=['GET'])
@jwt_required()
def get_screening_history():
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        screening_tests = ScreeningTest.query.filter_by(user_id=current_user_id)\
                                            .order_by(ScreeningTest.created_at.desc()).all()
        
        return jsonify({
            'screening_history': [test.to_dict() for test in screening_tests],
            'total_tests': len(screening_tests)
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch screening history: {str(e)}'}), 500

@screening_bp.route('/<int:test_id>', methods=['GET'])
@jwt_required()
def get_screening_result(test_id):
    try:
        current_user_id = int(get_jwt_identity())
        
        screening_test = ScreeningTest.query.filter_by(
            id=test_id, 
            user_id=current_user_id
        ).first()
        
        if not screening_test:
            return jsonify({'error': 'Screening test not found'}), 404
        
        return jsonify(screening_test.to_dict()), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch screening result: {str(e)}'}), 500

@screening_bp.route('/upload', methods=['POST'])
@jwt_required()
def upload_lab_results():
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # This would typically handle file uploads
        # For now, we'll accept file paths/URLs in the request
        data = request.get_json()
        
        if not data or not data.get('files'):
            return jsonify({'error': 'Files are required'}), 400
        
        files = data['files']
        file_type = data.get('file_type', 'lab_results')
        
        screening_test = ScreeningTest(
            user_id=current_user_id,
            test_type='lab_upload',
            risk_level='pending',  # Will be updated after analysis
            recommendations=json.dumps(["Upload submitted for analysis"])
        )
        
        screening_test.set_uploaded_files(files)
        
        # Here you would typically process the uploaded files
        # For now, we'll just store them
        screening_test.ai_analysis = "Files uploaded successfully. Analysis pending."
        
        db.session.add(screening_test)
        db.session.commit()
        
        return jsonify({
            'message': 'Files uploaded successfully',
            'screening_result': screening_test.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'File upload failed: {str(e)}'}), 500