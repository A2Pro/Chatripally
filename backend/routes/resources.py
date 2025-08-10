from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, Article, MedicalProfile, db
from datetime import datetime
import json

resources_bp = Blueprint('resources', __name__)

@resources_bp.route('/articles', methods=['GET'])
@jwt_required()
def get_articles():
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get query parameters
        category = request.args.get('category')
        cancer_type = request.args.get('cancer_type')
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 20))
        
        # Build query
        query = Article.query.filter_by(is_published=True)
        
        if category:
            query = query.filter_by(category=category)
        
        # Filter by cancer type if specified
        if cancer_type:
            query = query.filter(Article.cancer_types.contains(cancer_type))
        
        # Order by creation date
        query = query.order_by(Article.created_at.desc())
        
        # Paginate
        articles = query.paginate(
            page=page,
            per_page=per_page,
            error_out=False
        )
        
        return jsonify({
            'articles': [article.to_dict() for article in articles.items],
            'total': articles.total,
            'pages': articles.pages,
            'current_page': page,
            'has_next': articles.has_next,
            'has_prev': articles.has_prev
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch articles: {str(e)}'}), 500

@resources_bp.route('/articles/personalized', methods=['GET'])
@jwt_required()
def get_personalized_articles():
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get user's medical profile for personalization
        medical_profile = user.medical_profile
        personalized_articles = []
        
        if medical_profile and medical_profile.cancer_type:
            # Get articles specific to user's cancer type
            cancer_specific = Article.query.filter(
                Article.is_published == True,
                Article.cancer_types.contains(medical_profile.cancer_type)
            ).order_by(Article.created_at.desc()).limit(10).all()
            
            personalized_articles.extend(cancer_specific)
        
        # Get general wellness articles
        general_articles = Article.query.filter(
            Article.is_published == True,
            Article.category.in_(['general', 'diet', 'exercise', 'mental_health'])
        ).order_by(Article.created_at.desc()).limit(5).all()
        
        personalized_articles.extend(general_articles)
        
        # Remove duplicates while preserving order
        seen = set()
        unique_articles = []
        for article in personalized_articles:
            if article.id not in seen:
                seen.add(article.id)
                unique_articles.append(article)
        
        return jsonify({
            'personalized_articles': [article.to_dict() for article in unique_articles[:15]],
            'total': len(unique_articles),
            'personalization_based_on': {
                'cancer_type': medical_profile.cancer_type if medical_profile else None,
                'cancer_stage': medical_profile.cancer_stage if medical_profile else None
            }
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch personalized articles: {str(e)}'}), 500

@resources_bp.route('/articles/<int:article_id>', methods=['GET'])
@jwt_required()
def get_article_details(article_id):
    try:
        article = Article.query.filter_by(id=article_id, is_published=True).first()
        
        if not article:
            return jsonify({'error': 'Article not found'}), 404
        
        return jsonify(article.to_dict()), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch article details: {str(e)}'}), 500

@resources_bp.route('/articles/categories', methods=['GET'])
def get_article_categories():
    try:
        categories = db.session.query(Article.category).filter_by(is_published=True).distinct().all()
        category_list = [cat[0] for cat in categories]
        
        return jsonify({
            'categories': category_list,
            'category_descriptions': {
                'general': 'General cancer information and awareness',
                'diet': 'Nutrition and dietary recommendations',
                'exercise': 'Physical activity and fitness guidance',
                'mental_health': 'Emotional wellbeing and mental health support',
                'treatment': 'Treatment options and medical procedures'
            }
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch categories: {str(e)}'}), 500

@resources_bp.route('/lifestyle-tips', methods=['GET'])
@jwt_required()
def get_lifestyle_tips():
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # General lifestyle tips
        general_tips = [
            {
                "category": "diet",
                "title": "Anti-Cancer Foods",
                "description": "Include colorful fruits and vegetables, whole grains, and lean proteins in your diet.",
                "tips": [
                    "Eat at least 5 servings of fruits and vegetables daily",
                    "Choose whole grains over refined carbohydrates",
                    "Include omega-3 rich foods like salmon and walnuts",
                    "Limit processed and red meat consumption",
                    "Stay hydrated with plenty of water"
                ]
            },
            {
                "category": "exercise",
                "title": "Safe Physical Activity",
                "description": "Regular exercise can help improve treatment outcomes and overall well-being.",
                "tips": [
                    "Start with light activities like walking",
                    "Aim for 150 minutes of moderate exercise weekly",
                    "Include strength training exercises 2-3 times per week",
                    "Listen to your body and rest when needed",
                    "Consult with your healthcare team before starting new activities"
                ]
            },
            {
                "category": "mental_health",
                "title": "Emotional Wellbeing",
                "description": "Taking care of your mental health is as important as physical health.",
                "tips": [
                    "Practice stress-reduction techniques like meditation",
                    "Stay connected with friends and family",
                    "Consider joining support groups",
                    "Maintain hobbies and activities you enjoy",
                    "Don't hesitate to seek professional counseling"
                ]
            }
        ]
        
        # Add personalized tips based on medical profile
        medical_profile = user.medical_profile
        personalized_tips = []
        
        if medical_profile:
            if medical_profile.cancer_type == 'breast_cancer':
                personalized_tips.append({
                    "category": "specific",
                    "title": "Breast Cancer Management",
                    "description": "Specific recommendations for breast cancer patients.",
                    "tips": [
                        "Perform regular self-examinations",
                        "Maintain a healthy weight",
                        "Limit alcohol consumption",
                        "Consider genetic counseling if applicable"
                    ]
                })
            elif medical_profile.cancer_type == 'lung_cancer':
                personalized_tips.append({
                    "category": "specific",
                    "title": "Lung Cancer Management",
                    "description": "Specific recommendations for lung cancer patients.",
                    "tips": [
                        "Quit smoking and avoid secondhand smoke",
                        "Practice breathing exercises",
                        "Monitor air quality in your environment",
                        "Get regular flu and pneumonia vaccines"
                    ]
                })
        
        return jsonify({
            'general_tips': general_tips,
            'personalized_tips': personalized_tips,
            'user_cancer_type': medical_profile.cancer_type if medical_profile else None
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch lifestyle tips: {str(e)}'}), 500

@resources_bp.route('/emergency-resources', methods=['GET'])
@jwt_required()
def get_emergency_resources():
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        emergency_resources = {
            'hotlines': [
                {
                    'name': 'National Cancer Institute Cancer Information Service',
                    'phone': '1-800-4-CANCER (1-800-422-6237)',
                    'description': '24/7 cancer information and support',
                    'website': 'https://www.cancer.gov'
                },
                {
                    'name': 'American Cancer Society',
                    'phone': '1-800-227-2345',
                    'description': '24/7 cancer helpline',
                    'website': 'https://www.cancer.org'
                },
                {
                    'name': 'CancerCare Helpline',
                    'phone': '1-800-813-4673',
                    'description': 'Free counseling and support',
                    'website': 'https://www.cancercare.org'
                }
            ],
            'warning_signs': [
                'Severe or persistent pain',
                'High fever (over 100.4°F/38°C)',
                'Difficulty breathing',
                'Severe nausea or vomiting',
                'Signs of infection',
                'Unusual bleeding',
                'Severe fatigue or weakness'
            ],
            'when_to_call_911': [
                'Chest pain or difficulty breathing',
                'Severe allergic reactions',
                'Loss of consciousness',
                'Severe bleeding that won\'t stop',
                'Signs of stroke (face drooping, arm weakness, speech difficulty)'
            ],
            'local_emergency_contacts': {
                'user_location': f"{user.city}, {user.state}" if user.city and user.state else "Location not provided",
                'nearest_hospital': "Contact your healthcare provider for nearest emergency facilities"
            }
        }
        
        return jsonify(emergency_resources), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch emergency resources: {str(e)}'}), 500

@resources_bp.route('/treatment-centers', methods=['GET'])
@jwt_required()
def get_treatment_centers():
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # This would typically integrate with external APIs or databases
        # For now, providing general information
        treatment_centers = [
            {
                'name': 'MD Anderson Cancer Center',
                'location': 'Houston, TX',
                'specialties': ['All cancer types', 'Research', 'Clinical trials'],
                'website': 'https://www.mdanderson.org',
                'phone': '1-877-632-6789'
            },
            {
                'name': 'Memorial Sloan Kettering Cancer Center',
                'location': 'New York, NY',
                'specialties': ['All cancer types', 'Precision medicine'],
                'website': 'https://www.mskcc.org',
                'phone': '1-800-525-2225'
            },
            {
                'name': 'Mayo Clinic',
                'location': 'Multiple locations',
                'specialties': ['Comprehensive cancer care'],
                'website': 'https://www.mayoclinic.org',
                'phone': '1-800-446-2001'
            }
        ]
        
        return jsonify({
            'treatment_centers': treatment_centers,
            'user_location': f"{user.city}, {user.state}" if user.city and user.state else None,
            'note': 'Contact these centers directly for more information about services and location-specific details'
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch treatment centers: {str(e)}'}), 500