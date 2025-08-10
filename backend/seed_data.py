#!/usr/bin/env python3
"""
Database seeding script to add test users and sample data
"""

from app import app
from models import db, User, Specialist, SupportGroup, SupportGroupMember, Article, Message, GroupMessage
from werkzeug.security import generate_password_hash
from datetime import datetime, timedelta
import json

def create_test_users():
    """Create test users for the application"""
    test_users = [
        {
            'email': 'alice@example.com',
            'password': 'password123',
            'first_name': 'Alice',
            'last_name': 'Johnson',
            'phone': '(555) 123-4567',
            'city': 'San Francisco',
            'state': 'CA',
            'zip_code': '94102',
            'latitude': 37.7749,
            'longitude': -122.4194
        },
        {
            'email': 'bob@example.com',
            'password': 'password123',
            'first_name': 'Bob',
            'last_name': 'Smith',
            'phone': '(555) 234-5678',
            'city': 'Los Angeles',
            'state': 'CA',
            'zip_code': '90210',
            'latitude': 34.0522,
            'longitude': -118.2437
        },
        {
            'email': 'carol@example.com',
            'password': 'password123',
            'first_name': 'Carol',
            'last_name': 'Williams',
            'phone': '(555) 345-6789',
            'city': 'New York',
            'state': 'NY',
            'zip_code': '10001',
            'latitude': 40.7128,
            'longitude': -74.0060
        },
        {
            'email': 'david@example.com',
            'password': 'password123',
            'first_name': 'David',
            'last_name': 'Brown',
            'phone': '(555) 456-7890',
            'city': 'Chicago',
            'state': 'IL',
            'zip_code': '60601',
            'latitude': 41.8781,
            'longitude': -87.6298
        },
        {
            'email': 'emma@example.com',
            'password': 'password123',
            'first_name': 'Emma',
            'last_name': 'Davis',
            'phone': '(555) 567-8901',
            'city': 'Houston',
            'state': 'TX',
            'zip_code': '77001',
            'latitude': 29.7604,
            'longitude': -95.3698
        }
    ]
    
    created_users = []
    for user_data in test_users:
        # Check if user already exists
        existing_user = User.query.filter_by(email=user_data['email']).first()
        if existing_user:
            print(f"User {user_data['email']} already exists, skipping...")
            created_users.append(existing_user)
            continue
            
        user = User(
            email=user_data['email'],
            first_name=user_data['first_name'],
            last_name=user_data['last_name'],
            phone=user_data['phone'],
            city=user_data['city'],
            state=user_data['state'],
            zip_code=user_data['zip_code'],
            latitude=user_data['latitude'],
            longitude=user_data['longitude'],
            email_verified=True
        )
        user.set_password(user_data['password'])
        db.session.add(user)
        created_users.append(user)
        print(f"Created user: {user_data['first_name']} {user_data['last_name']} ({user_data['email']})")
    
    db.session.commit()
    return created_users

def create_specialists():
    """Create test specialists"""
    specialists_data = [
        {
            'name': 'Dr. Sarah Johnson',
            'specialty': 'Medical Oncology',
            'hospital_affiliation': 'City Medical Center',
            'address': '123 Health Street, San Francisco, CA 94102',
            'city': 'San Francisco',
            'state': 'CA',
            'zip_code': '94102',
            'latitude': 37.7849,
            'longitude': -122.4094,
            'phone': '(415) 555-0101',
            'email': 'dr.johnson@citymedical.com',
            'rating': 4.8,
            'total_reviews': 127,
            'accepts_new_patients': True
        },
        {
            'name': 'Dr. Michael Chen',
            'specialty': 'Radiation Oncology',
            'hospital_affiliation': 'University Hospital',
            'address': '456 Medical Avenue, Los Angeles, CA 90210',
            'city': 'Los Angeles',
            'state': 'CA',
            'zip_code': '90210',
            'latitude': 34.0622,
            'longitude': -118.2337,
            'phone': '(310) 555-0202',
            'email': 'dr.chen@university.edu',
            'rating': 4.9,
            'total_reviews': 89,
            'accepts_new_patients': True
        },
        {
            'name': 'Dr. Emily Rodriguez',
            'specialty': 'Surgical Oncology',
            'hospital_affiliation': 'Memorial Cancer Center',
            'address': '789 Care Boulevard, New York, NY 10001',
            'city': 'New York',
            'state': 'NY',
            'zip_code': '10001',
            'latitude': 40.7228,
            'longitude': -74.0160,
            'phone': '(212) 555-0303',
            'email': 'dr.rodriguez@memorial.org',
            'rating': 4.7,
            'total_reviews': 203,
            'accepts_new_patients': False
        },
        {
            'name': 'Dr. Robert Kim',
            'specialty': 'Hematology-Oncology',
            'hospital_affiliation': 'Regional Medical Center',
            'address': '321 Treatment Way, Chicago, IL 60601',
            'city': 'Chicago',
            'state': 'IL',
            'zip_code': '60601',
            'latitude': 41.8881,
            'longitude': -87.6198,
            'phone': '(312) 555-0404',
            'email': 'dr.kim@regional.com',
            'rating': 4.6,
            'total_reviews': 156,
            'accepts_new_patients': True
        }
    ]
    
    created_specialists = []
    for spec_data in specialists_data:
        # Check if specialist already exists
        existing_specialist = Specialist.query.filter_by(email=spec_data['email']).first()
        if existing_specialist:
            print(f"Specialist {spec_data['name']} already exists, skipping...")
            created_specialists.append(existing_specialist)
            continue
            
        specialist = Specialist(**spec_data)
        db.session.add(specialist)
        created_specialists.append(specialist)
        print(f"Created specialist: {spec_data['name']} ({spec_data['specialty']})")
    
    db.session.commit()
    return created_specialists

def create_support_groups(users):
    """Create test support groups"""
    if len(users) < 3:
        print("Not enough users to create support groups")
        return []
        
    groups_data = [
        {
            'name': 'Breast Cancer Warriors',
            'description': 'A supportive community for those facing breast cancer together.',
            'cancer_type': 'breast_cancer',
            'cancer_stage': None,
            'is_private': False,
            'max_members': 50,
            'created_by': users[0].id
        },
        {
            'name': 'Hope & Healing Circle',
            'description': 'Supporting each other through all types of cancer journeys.',
            'cancer_type': None,
            'cancer_stage': None,
            'is_private': False,
            'max_members': 100,
            'created_by': users[1].id
        },
        {
            'name': 'Survivors Unite',
            'description': 'For cancer survivors sharing strength and experiences.',
            'cancer_type': None,
            'cancer_stage': None,
            'is_private': False,
            'max_members': 75,
            'created_by': users[2].id
        }
    ]
    
    created_groups = []
    for group_data in groups_data:
        # Check if group already exists
        existing_group = SupportGroup.query.filter_by(name=group_data['name']).first()
        if existing_group:
            print(f"Support group {group_data['name']} already exists, skipping...")
            created_groups.append(existing_group)
            continue
            
        group = SupportGroup(**group_data)
        db.session.add(group)
        db.session.flush()  # Get the group ID
        
        # Add creator as admin member
        membership = SupportGroupMember(
            user_id=group_data['created_by'],
            group_id=group.id,
            role='admin'
        )
        db.session.add(membership)
        
        # Add other users as members
        for i, user in enumerate(users[1:4]):  # Add 3 more users as members
            if user.id != group_data['created_by']:
                membership = SupportGroupMember(
                    user_id=user.id,
                    group_id=group.id,
                    role='member'
                )
                db.session.add(membership)
        
        created_groups.append(group)
        print(f"Created support group: {group_data['name']}")
    
    db.session.commit()
    return created_groups

def create_sample_messages(users):
    """Create sample direct messages between users"""
    if len(users) < 2:
        print("Not enough users to create messages")
        return
        
    messages_data = [
        {
            'sender_id': users[0].id,
            'recipient_id': users[1].id,
            'content': 'Hi! I saw you joined the Breast Cancer Warriors group. How are you doing?',
            'message_type': 'text'
        },
        {
            'sender_id': users[1].id,
            'recipient_id': users[0].id,
            'content': 'Thank you for reaching out! It\'s been a tough journey but I\'m staying positive.',
            'message_type': 'text'
        },
        {
            'sender_id': users[0].id,
            'recipient_id': users[2].id,
            'content': 'Hope you\'re having a good day! The support group meeting was really helpful.',
            'message_type': 'text'
        },
        {
            'sender_id': users[2].id,
            'recipient_id': users[0].id,
            'content': 'Yes, it was! I really appreciate everyone sharing their experiences.',
            'message_type': 'text'
        }
    ]
    
    for msg_data in messages_data:
        message = Message(**msg_data)
        db.session.add(message)
        print(f"Created message from {users[msg_data['sender_id']-1].first_name} to {users[msg_data['recipient_id']-1].first_name}")
    
    db.session.commit()

def create_group_messages(groups, users):
    """Create sample group messages"""
    if not groups or len(users) < 2:
        print("Not enough groups or users to create group messages")
        return
        
    group_messages_data = [
        {
            'group_id': groups[0].id,
            'sender_id': users[0].id,
            'content': 'Welcome everyone to our support group! Feel free to share and ask questions.',
            'message_type': 'text'
        },
        {
            'group_id': groups[0].id,
            'sender_id': users[1].id,
            'content': 'Thank you for creating this space. It means a lot to have this community.',
            'message_type': 'text'
        },
        {
            'group_id': groups[1].id,
            'sender_id': users[1].id,
            'content': 'Hope everyone is having a peaceful day. Sending healing thoughts to all.',
            'message_type': 'text'
        },
        {
            'group_id': groups[1].id,
            'sender_id': users[2].id,
            'content': 'Thank you! The positivity in this group really helps during difficult times.',
            'message_type': 'text'
        }
    ]
    
    for msg_data in group_messages_data:
        message = GroupMessage(**msg_data)
        db.session.add(message)
        print(f"Created group message in {groups[0].name if msg_data['group_id'] == groups[0].id else groups[1].name}")
    
    db.session.commit()

def create_articles():
    """Create sample health articles"""
    articles_data = [
        {
            'title': 'Understanding Your Cancer Diagnosis: A Guide for Patients',
            'content': '''Getting a cancer diagnosis can be overwhelming. This guide helps you understand what comes next...
            
            ## Key Steps After Diagnosis
            1. Take time to process the information
            2. Prepare questions for your healthcare team
            3. Seek support from family and friends
            4. Consider joining a support group
            
            ## Important Questions to Ask
            - What type of cancer do I have?
            - What stage is my cancer?
            - What are my treatment options?
            - What are the side effects of treatment?
            
            Remember, you are not alone in this journey.''',
            'category': 'general',
            'cancer_types': json.dumps(['breast_cancer', 'lung_cancer', 'colorectal_cancer']),
            'author': 'Dr. Jane Medical',
            'is_published': True
        },
        {
            'title': 'Nutrition During Cancer Treatment',
            'content': '''Proper nutrition plays a crucial role during cancer treatment...
            
            ## Key Nutritional Guidelines
            - Stay hydrated
            - Eat small, frequent meals
            - Focus on protein-rich foods
            - Include fruits and vegetables
            
            ## Foods to Consider
            - Lean proteins (chicken, fish, beans)
            - Whole grains
            - Fresh fruits and vegetables
            - Healthy fats (avocado, nuts)''',
            'category': 'diet',
            'cancer_types': json.dumps([]),
            'author': 'Nutritionist Sarah Health',
            'is_published': True
        },
        {
            'title': 'Mental Health and Cancer: Coping Strategies',
            'content': '''A cancer diagnosis affects not only physical health but mental health too...
            
            ## Coping Strategies
            1. Acknowledge your feelings
            2. Stay connected with loved ones
            3. Practice relaxation techniques
            4. Consider professional counseling
            
            ## When to Seek Help
            - Persistent sadness or anxiety
            - Loss of interest in activities
            - Difficulty sleeping
            - Thoughts of self-harm''',
            'category': 'mental_health',
            'cancer_types': json.dumps([]),
            'author': 'Dr. Mind Wellness',
            'is_published': True
        }
    ]
    
    for article_data in articles_data:
        # Check if article already exists
        existing_article = Article.query.filter_by(title=article_data['title']).first()
        if existing_article:
            print(f"Article '{article_data['title']}' already exists, skipping...")
            continue
            
        article = Article(**article_data)
        db.session.add(article)
        print(f"Created article: {article_data['title']}")
    
    db.session.commit()

def seed_database():
    """Main function to seed the database with test data"""
    print("Starting database seeding...")
    
    # Create all tables if they don't exist
    db.create_all()
    
    # Create test users
    print("\n1. Creating test users...")
    users = create_test_users()
    
    # Create specialists
    print("\n2. Creating specialists...")
    specialists = create_specialists()
    
    # Create support groups
    print("\n3. Creating support groups...")
    groups = create_support_groups(users)
    
    # Create sample messages
    print("\n4. Creating sample messages...")
    create_sample_messages(users)
    
    # Create group messages
    print("\n5. Creating group messages...")
    create_group_messages(groups, users)
    
    # Create articles
    print("\n6. Creating health articles...")
    create_articles()
    
    print("\n✅ Database seeding completed successfully!")
    print("\nTest user credentials:")
    print("Email: alice@example.com | Password: password123")
    print("Email: bob@example.com | Password: password123") 
    print("Email: carol@example.com | Password: password123")
    print("Email: david@example.com | Password: password123")
    print("Email: emma@example.com | Password: password123")

if __name__ == '__main__':
    with app.app_context():
        seed_database()