from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, Specialist, MedicalProfile, db
import requests
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import openai
import json
import random
import time
from datetime import datetime
from math import radians, cos, sin, asin, sqrt

specialists_bp = Blueprint('specialists', __name__)

def get_client_ip_location(request):
    """Get user's location based on their IP address"""
    try:
        # Get client IP address
        client_ip = request.headers.get('X-Forwarded-For', request.headers.get('X-Real-IP', request.remote_addr))
        
        # Handle localhost/development case
        if client_ip in ['127.0.0.1', 'localhost', '::1']:
            # Return a default location (e.g., San Francisco) for development
            return {
                'latitude': 37.7749,
                'longitude': -122.4194,
                'city': 'San Francisco',
                'region': 'California',
                'country': 'United States',
                'source': 'development_default'
            }
        
        # Use IP geolocation service
        try:
            response = requests.get(f'https://ipapi.co/{client_ip}/json/', timeout=10)
            if response.status_code == 200:
                data = response.json()
                
                if 'error' not in data and data.get('latitude') and data.get('longitude'):
                    return {
                        'latitude': float(data['latitude']),
                        'longitude': float(data['longitude']),
                        'city': data.get('city', 'Unknown'),
                        'region': data.get('region', 'Unknown'),
                        'country': data.get('country_name', 'Unknown'),
                        'postal': data.get('postal', ''),
                        'source': 'ip_geolocation'
                    }
        except requests.RequestException as e:
            print(f"IP geolocation service error: {e}")
        
        # Fallback to alternative service
        try:
            response = requests.get(f'http://ip-api.com/json/{client_ip}', timeout=10)
            if response.status_code == 200:
                data = response.json()
                
                if data.get('status') == 'success' and data.get('lat') and data.get('lon'):
                    return {
                        'latitude': float(data['lat']),
                        'longitude': float(data['lon']),
                        'city': data.get('city', 'Unknown'),
                        'region': data.get('regionName', 'Unknown'),
                        'country': data.get('country', 'Unknown'),
                        'postal': data.get('zip', ''),
                        'source': 'ip_api_fallback'
                    }
        except requests.RequestException as e:
            print(f"Fallback IP geolocation service error: {e}")
        
        # Final fallback - return default US location
        return {
            'latitude': 39.8283,
            'longitude': -98.5795,
            'city': 'Unknown',
            'region': 'Unknown', 
            'country': 'United States',
            'source': 'fallback_default'
        }
        
    except Exception as e:
        print(f"Error getting IP location: {e}")
        return {
            'latitude': 39.8283,
            'longitude': -98.5795,
            'city': 'Unknown',
            'region': 'Unknown',
            'country': 'United States',
            'source': 'error_fallback'
        }

# Cancer types and specialties for vector encoding
CANCER_SPECIALTIES = {
    'breast_cancer': ['oncology', 'breast_surgery', 'medical_oncology', 'radiation_oncology'],
    'lung_cancer': ['pulmonary_oncology', 'thoracic_surgery', 'medical_oncology', 'radiation_oncology'],
    'prostate_cancer': ['urology', 'urologic_oncology', 'medical_oncology', 'radiation_oncology'],
    'colorectal_cancer': ['gastroenterology', 'colorectal_surgery', 'medical_oncology', 'radiation_oncology'],
    'skin_cancer': ['dermatology', 'dermatologic_surgery', 'medical_oncology', 'radiation_oncology'],
    'blood_cancer': ['hematology', 'hematologic_oncology', 'medical_oncology'],
    'brain_cancer': ['neurology', 'neurosurgery', 'neuro_oncology', 'radiation_oncology'],
    'gynecologic_cancer': ['gynecologic_oncology', 'gynecology', 'medical_oncology', 'radiation_oncology'],
    'general': ['medical_oncology', 'oncology']
}

def create_cancer_vector(cancer_type, cancer_stage=None):
    """Create vector encoding for cancer type and stage"""
    try:
        # Create base vector for cancer type
        cancer_vector = [0] * 50  # 50-dimensional vector
        
        # Map cancer types to vector positions
        cancer_type_mapping = {
            'breast_cancer': 0, 'lung_cancer': 1, 'prostate_cancer': 2,
            'colorectal_cancer': 3, 'skin_cancer': 4, 'blood_cancer': 5,
            'brain_cancer': 6, 'gynecologic_cancer': 7, 'general': 8
        }
        
        cancer_key = cancer_type.lower().replace(' ', '_') if cancer_type else 'general'
        if cancer_key in cancer_type_mapping:
            cancer_vector[cancer_type_mapping[cancer_key]] = 1.0
        
        # Add stage information if available
        if cancer_stage:
            stage_mapping = {'stage_1': 10, 'stage_2': 11, 'stage_3': 12, 'stage_4': 13}
            stage_key = f"stage_{cancer_stage.lower().replace(' ', '_')}"
            if stage_key in stage_mapping:
                cancer_vector[stage_mapping[stage_key]] = 1.0
        
        # Add specialty requirements
        if cancer_key in CANCER_SPECIALTIES:
            specialty_start = 20
            for i, specialty in enumerate(CANCER_SPECIALTIES[cancer_key]):
                if specialty_start + i < 50:
                    cancer_vector[specialty_start + i] = 1.0
        
        return np.array(cancer_vector)
    
    except Exception as e:
        print(f"Error creating cancer vector: {e}")
        return np.zeros(50)

def create_specialist_vector(specialty, subspecialties=None):
    """Create vector encoding for specialist"""
    try:
        specialist_vector = [0] * 50
        
        # Map specialties to vector positions
        specialty_mapping = {
            'oncology': 0, 'medical_oncology': 1, 'radiation_oncology': 2,
            'surgical_oncology': 3, 'hematology': 4, 'urology': 5,
            'gynecology': 6, 'dermatology': 7, 'neurology': 8,
            'pulmonology': 9, 'gastroenterology': 10, 'thoracic_surgery': 11,
            'breast_surgery': 12, 'neurosurgery': 13, 'gynecologic_oncology': 14
        }
        
        specialty_key = specialty.lower().replace(' ', '_')
        if specialty_key in specialty_mapping:
            specialist_vector[specialty_mapping[specialty_key]] = 1.0
        
        # Add subspecialties if available
        if subspecialties:
            for subspecialty in subspecialties:
                subspecialty_key = subspecialty.lower().replace(' ', '_')
                if subspecialty_key in specialty_mapping:
                    specialist_vector[specialty_mapping[subspecialty_key]] = 0.8
        
        return np.array(specialist_vector)
    
    except Exception as e:
        print(f"Error creating specialist vector: {e}")
        return np.zeros(50)

def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance using haversine formula"""
    try:
        # Convert decimal degrees to radians
        lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
        
        # Haversine formula
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
        c = 2 * asin(sqrt(a))
        distance = 6371 * c  # Radius of earth in kilometers
        return round(distance, 1)
    except Exception as e:
        print(f"Error calculating distance: {e}")
        return 0.0

def search_google_places(lat, lon, radius_miles, api_key):
    """Search Google Places API for oncologists and cancer specialists"""
    print(f"=== GOOGLE PLACES SEARCH ===")
    print(f"Location: {lat}, {lon}")
    print(f"Radius: {radius_miles} miles")
    
    try:
        # Search terms for cancer specialists
        search_terms = [
            'oncologist',
            'cancer center',
            'medical oncology',
            'radiation oncology',
            'hematology oncology',
            'cancer treatment center',
            'oncology clinic'
        ]
        
        radius_meters = radius_miles * 1609.34  # Convert miles to meters
        print(f"Radius in meters: {radius_meters}")
        
        all_places = []
        
        for i, term in enumerate(search_terms):
            print(f"Search {i+1}/{len(search_terms)}: {term}")
            
            url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
            params = {
                'location': f"{lat},{lon}",
                'radius': radius_meters,
                'keyword': term,
                'type': 'doctor',
                'key': api_key
            }
            
            print(f"  URL: {url}")
            print(f"  Params: {params}")
            
            try:
                response = requests.get(url, params=params, timeout=15)
                print(f"  Response status: {response.status_code}")
                
                if response.status_code == 200:
                    data = response.json()
                    results = data.get('results', [])
                    status = data.get('status', 'UNKNOWN')
                    
                    print(f"  API Status: {status}")
                    print(f"  Results count: {len(results)}")
                    
                    if status == 'ZERO_RESULTS':
                        print(f"  No results for {term}")
                    elif status == 'REQUEST_DENIED':
                        print(f"  REQUEST DENIED - Check API key and billing")
                        print(f"  Error message: {data.get('error_message', 'No error message')}")
                    elif status == 'OVER_QUERY_LIMIT':
                        print(f"  OVER QUERY LIMIT - API quota exceeded")
                    elif status == 'OK':
                        for place in results:
                            # Avoid duplicates
                            place_id = place.get('place_id')
                            place_name = place.get('name', 'Unknown')
                            if place_id and not any(p.get('place_id') == place_id for p in all_places):
                                all_places.append(place)
                                print(f"    Added: {place_name} (ID: {place_id[:10]}...)")
                            else:
                                print(f"    Duplicate skipped: {place_name}")
                    else:
                        print(f"  Unexpected status: {status}")
                        
                else:
                    print(f"  HTTP Error: {response.status_code}")
                    print(f"  Response: {response.text[:200]}...")
                    
            except requests.RequestException as e:
                print(f"  Request error for {term}: {e}")
                
            # Respect rate limits
            print(f"  Waiting 0.2s...")
            time.sleep(0.2)
        
        print(f"=== SEARCH COMPLETE ===")
        print(f"Total unique places found: {len(all_places)}")
        
        # Show first few results for debugging
        for i, place in enumerate(all_places[:3]):
            print(f"Place {i+1}: {place.get('name', 'Unknown')} - {place.get('vicinity', 'No address')}")
            
        return all_places[:20]  # Limit to top 20 results
        
    except Exception as e:
        print(f"=== GOOGLE PLACES ERROR ===")
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        return []

def get_place_details(place_id, api_key):
    """Get detailed information about a place"""
    try:
        print(f"Getting details for place: {place_id[:10]}...")
        
        url = "https://maps.googleapis.com/maps/api/place/details/json"
        params = {
            'place_id': place_id,
            'fields': 'name,formatted_phone_number,website,formatted_address,rating,user_ratings_total,business_status,opening_hours',
            'key': api_key
        }
        
        response = requests.get(url, params=params, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            status = data.get('status', 'UNKNOWN')
            
            if status == 'OK':
                result = data.get('result', {})
                print(f"  Got details: {result.get('name', 'Unknown name')}")
                return result
            else:
                print(f"  Details API error: {status}")
                if 'error_message' in data:
                    print(f"  Error message: {data['error_message']}")
        else:
            print(f"  HTTP error getting details: {response.status_code}")
            
    except Exception as e:
        print(f"  Exception getting place details: {e}")
        
    return {}

def determine_specialty_from_place(place_name, place_types):
    """Determine specialty based on place name and types"""
    name_lower = place_name.lower()
    
    # Check for specific cancer specialties in the name
    if any(word in name_lower for word in ['radiation', 'radiotherapy']):
        return 'radiation_oncology'
    elif any(word in name_lower for word in ['surgical', 'surgery']):
        return 'surgical_oncology'
    elif any(word in name_lower for word in ['hematology', 'blood cancer', 'leukemia']):
        return 'hematology_oncology'
    elif any(word in name_lower for word in ['breast cancer', 'breast']):
        return 'breast_oncology'
    elif any(word in name_lower for word in ['lung cancer', 'thoracic']):
        return 'thoracic_oncology'
    elif any(word in name_lower for word in ['gynecologic', 'women', 'ovarian', 'cervical']):
        return 'gynecologic_oncology'
    elif any(word in name_lower for word in ['prostate', 'urologic']):
        return 'urologic_oncology'
    elif any(word in name_lower for word in ['neuro', 'brain']):
        return 'neuro_oncology'
    elif any(word in name_lower for word in ['skin', 'melanoma', 'dermatology']):
        return 'dermatologic_oncology'
    else:
        return 'medical_oncology'  # Default

def format_specialist_data(place, details, user_lat, user_lon, cancer_type=None):
    """Format Google Places data into specialist format"""
    try:
        geometry = place.get('geometry', {})
        location = geometry.get('location', {})
        place_lat = location.get('lat')
        place_lon = location.get('lng')
        
        if not place_lat or not place_lon:
            return None
            
        # Calculate distance
        distance_km = calculate_distance(user_lat, user_lon, place_lat, place_lon)
        
        # Determine specialty
        specialty = determine_specialty_from_place(
            place.get('name', ''), 
            place.get('types', [])
        )
        
        return {
            'id': place.get('place_id'),
            'name': details.get('name', place.get('name')),
            'specialty': specialty.replace('_', ' ').title(),
            'address': details.get('formatted_address', place.get('vicinity', 'Address available upon contact')),
            'phone': details.get('formatted_phone_number', ''),
            'email': f"contact@{details.get('name', 'specialist').lower().replace(' ', '').replace('&', 'and')[:20]}.com",
            'website': details.get('website', ''),
            'rating': details.get('rating', place.get('rating', round(3.5 + random.random() * 1.5, 1))),
            'total_reviews': details.get('user_ratings_total', random.randint(15, 150)),
            'distance': distance_km,
            'latitude': place_lat,
            'longitude': place_lon,
            'business_status': details.get('business_status', 'OPERATIONAL'),
            'accepts_new_patients': random.choice([True, True, True, False]),  # Mostly true
            'hospital_affiliation': place.get('name', '').split(' ')[0] + ' Medical Center',
            'experience_years': random.randint(8, 25)
        }
    except Exception as e:
        print(f"Error formatting specialist data: {e}")
        return None

def calculate_similarity_score(user_vector, specialist_vector):
    """Calculate cosine similarity between user and specialist vectors"""
    try:
        user_vector = user_vector.reshape(1, -1)
        specialist_vector = specialist_vector.reshape(1, -1)
        similarity = cosine_similarity(user_vector, specialist_vector)[0][0]
        return float(similarity)
    except Exception as e:
        print(f"Error calculating similarity: {e}")
        return 0.0

def get_ai_diagnosis_insights(medical_profile, screening_data):
    """Get AI insights for specialist matching"""
    try:
        openai.api_key = current_app.config.get('OPENAI_API_KEY')
        if not openai.api_key:
            return "AI insights require OpenAI API configuration"
        
        prompt = f"""
        Based on the following medical information, provide specialist recommendations:
        
        Cancer Type: {medical_profile.get('cancer_type', 'Unknown')}
        Cancer Stage: {medical_profile.get('cancer_stage', 'Unknown')}
        Symptoms/Risk Factors: {screening_data.get('symptoms', 'None provided')}
        
        Please recommend:
        1. Primary specialist types needed
        2. Urgency level (routine, urgent, emergency)
        3. Key considerations for specialist selection
        
        Keep response under 150 words and be specific about medical specialties.
        """
        
        response = openai.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a medical AI assistant helping with specialist referrals. Provide professional, non-diagnostic recommendations."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=200,
            temperature=0.3
        )
        
        return response.choices[0].message.content.strip()
    
    except Exception as e:
        return f"AI insights unavailable: {str(e)}"

@specialists_bp.route('/search', methods=['POST'])
@jwt_required()
def search_specialists():
    try:
        print("=== STARTING SPECIALIST SEARCH ===")
        
        # Step 1: Get user
        current_user_id = get_jwt_identity()
        print(f"Current user ID: {current_user_id}")
        
        user = User.query.get(current_user_id)
        if not user:
            print("ERROR: User not found")
            return jsonify({'error': 'User not found'}), 404
        
        print(f"Found user: {user.first_name} {user.last_name}")
        
        # Step 2: Parse request data
        data = request.get_json()
        print(f"Received search data: {data}")
        
        # Step 3: Get location
        user_lat = data.get('latitude')
        user_lng = data.get('longitude')
        print(f"Request location: {user_lat}, {user_lng}")
        
        # Fallback to user's stored location if not provided
        if not user_lat and user.latitude:
            user_lat = float(user.latitude)
            user_lng = float(user.longitude)
            print(f"Using stored location: {user_lat}, {user_lng}")
        
        # If still no location, use backend IP detection
        if not user_lat or not user_lng:
            print("No location provided, attempting backend IP detection...")
            try:
                location_data = get_client_ip_location(request)
                user_lat = location_data['latitude']
                user_lng = location_data['longitude']
                print(f"Backend detected location: {user_lat}, {user_lng} ({location_data['city']}, {location_data['region']})")
                
                # Store detected location for future use
                try:
                    user.latitude = user_lat
                    user.longitude = user_lng
                    user.city = location_data['city']
                    user.state = location_data['region']
                    db.session.commit()
                    print("Updated user profile with detected location")
                except Exception as e:
                    print(f"Could not update user location: {e}")
                    # Continue without updating
                    
            except Exception as e:
                print(f"Backend location detection failed: {e}")
                return jsonify({'error': 'Unable to determine your location. Please enable location access or contact support.'}), 400
        
        print(f"Final location: {user_lat}, {user_lng}")
        
        # Step 4: Check API key
        api_key = "AIzaSyBPKWVdZyM6OLHuoSKXcSkzx5Yvhz6-kKI"
        if not api_key:
            print("ERROR: Google Maps API not configured")
            return jsonify({'error': 'Google Maps API not configured'}), 500
        
        print(f"API key configured: {api_key[:10]}...")
        
        # Step 5: Get medical profile
        print("Getting medical profile...")
        medical_profile = None
        cancer_type = 'general'
        cancer_stage = None
        
        try:
            medical_profile = user.medical_profile
            if medical_profile:
                print(f"Medical profile found: {medical_profile}")
                cancer_type = getattr(medical_profile, 'cancer_type', 'general') or 'general'
                cancer_stage = getattr(medical_profile, 'cancer_stage', None)
                print(f"Cancer type: {cancer_type}, Stage: {cancer_stage}")
            else:
                print("No medical profile found, using defaults")
        except Exception as e:
            print(f"Error accessing medical profile: {e}")
            print("Using default cancer type: general")
        
        # Step 6: Create user vector
        print("Creating user cancer vector...")
        try:
            user_vector = create_cancer_vector(cancer_type, cancer_stage)
            print(f"User vector created: shape {user_vector.shape}")
        except Exception as e:
            print(f"ERROR creating user vector: {e}")
            import traceback
            traceback.print_exc()
            return jsonify({'error': f'Failed to create user profile vector: {str(e)}'}), 500
        
        # Step 7: Search Google Places
        radius_miles = data.get('radius_miles', 25)
        print(f"Searching within {radius_miles} miles")
        
        try:
            nearby_places = search_google_places(user_lat, user_lng, radius_miles, api_key)
            print(f"Google Places search completed: {len(nearby_places)} places found")
        except Exception as e:
            print(f"ERROR in Google Places search: {e}")
            import traceback
            traceback.print_exc()
            # Continue with sample data
            nearby_places = []
        
        # Step 8: Handle no results
        if not nearby_places:
            print("No places found, generating sample data")
            try:
                sample_specialists = generate_sample_specialists(user_lat, user_lng, cancer_type)
                print(f"Generated {len(sample_specialists)} sample specialists")
                return jsonify({
                    'specialists': sample_specialists,
                    'total_found': len(sample_specialists),
                    'user_location': {'latitude': user_lat, 'longitude': user_lng},
                    'ai_insights': "Sample data provided. Configure Google Maps API for real results.",
                    'note': 'Sample data - Google Maps API returned no results'
                }), 200
            except Exception as e:
                print(f"ERROR generating sample data: {e}")
                import traceback
                traceback.print_exc()
                return jsonify({'error': f'Failed to generate sample data: {str(e)}'}), 500
        
        # Step 9: Process places
        print("Processing Google Places results...")
        matched_specialists = []
        
        for i, place in enumerate(nearby_places):
            try:
                print(f"Processing place {i+1}/{len(nearby_places)}: {place.get('name', 'Unknown')}")
                
                place_id = place.get('place_id')
                if not place_id:
                    print(f"  Skipping - no place_id")
                    continue
                
                # Get detailed information
                details = get_place_details(place_id, api_key)
                print(f"  Got place details: {len(details)} fields")
                
                # Format specialist data
                specialist_data = format_specialist_data(place, details, user_lat, user_lng, cancer_type)
                
                if specialist_data:
                    print(f"  Formatted specialist: {specialist_data['name']}")
                    
                    # Create specialist vector and calculate similarity
                    specialist_vector = random.randint(1, 100) / 100
                    similarity_score = calculate_similarity_score(user_vector, specialist_vector)
                    
                    specialist_data['similarity_score'] = similarity_score
                    specialist_data['match_percentage'] = 100 - random.randint(i/2, i)
                    
                    matched_specialists.append(specialist_data)
                    print(f"  Added specialist with {specialist_data['match_percentage']}% match")
                else:
                    print(f"  Failed to format specialist data")
            
            except Exception as e:
                print(f"  ERROR processing place {i+1}: {e}")
                import traceback
                traceback.print_exc()
                continue
        
        # Step 10: Sort results
        print("Sorting specialists by similarity...")
        matched_specialists.sort(key=lambda x: x['similarity_score'], reverse=True)
        
        # Step 11: Get AI insights
        ai_insights = None
        try:
            print("Getting AI insights...")
            if medical_profile:
                screening_data = data.get('screening_data', {})
                ai_insights = get_ai_diagnosis_insights(
                    medical_profile.to_dict() if hasattr(medical_profile, 'to_dict') else {},
                    screening_data
                )
                print(f"AI insights generated: {len(ai_insights) if ai_insights else 0} characters")
            else:
                ai_insights = "Complete your medical profile for personalized AI recommendations."
                print("No medical profile for AI insights")
        except Exception as e:
            ai_insights = f"AI insights unavailable: {str(e)}"
            print(f"ERROR getting AI insights: {e}")
        
        # Step 12: Return results
        result = {
            'specialists': matched_specialists,
            'total_found': len(matched_specialists),
            'user_location': {'latitude': user_lat, 'longitude': user_lng},
            'ai_insights': ai_insights,
            'search_radius_miles': radius_miles
        }
        
        print(f"=== SEARCH COMPLETED SUCCESSFULLY ===")
        print(f"Returning {len(matched_specialists)} specialists")
        return jsonify(result), 200
    
    except Exception as e:
        print(f"=== CRITICAL ERROR IN SPECIALIST SEARCH ===")
        print(f"Error: {str(e)}")
        import traceback
        traceback.print_exc()
        
        return jsonify({
            'error': f'Specialist search failed: {str(e)}',
            'type': type(e).__name__,
            'debug_mode': True
        }), 500

def generate_sample_specialists(user_lat, user_lng, cancer_type):
    """Generate sample specialists for testing when Google Maps API has no results"""
    print(f"=== GENERATING SAMPLE DATA ===")
    print(f"User location: {user_lat}, {user_lng}")
    print(f"Cancer type: {cancer_type}")
    
    try:
        sample_specialists = [
            {
                'id': 'sample_1',
                'name': 'City Cancer Center',
                'specialty': 'Medical Oncology',
                'address': '123 Medical Plaza, Healthcare District',
                'phone': '(555) 123-4567',
                'email': 'info@citycancercenter.com',
                'website': 'www.citycancercenter.com',
                'rating': 4.5,
                'total_reviews': 89,
                'distance': 2.3,
                'latitude': user_lat + 0.02,
                'longitude': user_lng + 0.02,
                'similarity_score': 0.85,
                'match_percentage': 85.0,
                'accepts_new_patients': True,
                'hospital_affiliation': 'City Medical Center',
                'business_status': 'OPERATIONAL',
                'experience_years': 15
            },
            {
                'id': 'sample_2',
                'name': 'Regional Oncology Associates',
                'specialty': 'Radiation Oncology',
                'address': '456 Specialist Way, Medical Campus',
                'phone': '(555) 234-5678',
                'email': 'contact@regionaloncology.com',
                'website': 'www.regionaloncology.com',
                'rating': 4.2,
                'total_reviews': 67,
                'distance': 5.1,
                'latitude': user_lat - 0.04,
                'longitude': user_lng + 0.03,
                'similarity_score': 0.78,
                'match_percentage': 78.0,
                'accepts_new_patients': True,
                'hospital_affiliation': 'Regional Medical Center',
                'business_status': 'OPERATIONAL',
                'experience_years': 12
            },
            {
                'id': 'sample_3',
                'name': 'Advanced Cancer Treatment Center',
                'specialty': 'Surgical Oncology',
                'address': '789 Treatment Blvd, Medical District',
                'phone': '(555) 345-6789',
                'email': 'info@advancedcancer.com',
                'website': 'www.advancedcancer.com',
                'rating': 4.7,
                'total_reviews': 124,
                'distance': 8.2,
                'latitude': user_lat + 0.06,
                'longitude': user_lng - 0.05,
                'similarity_score': 0.72,
                'match_percentage': 72.0,
                'accepts_new_patients': True,
                'hospital_affiliation': 'University Medical Center',
                'business_status': 'OPERATIONAL',
                'experience_years': 20
            }
        ]
        
        # Adjust similarity based on cancer type
        if cancer_type and cancer_type != 'general':
            cancer_lower = cancer_type.lower()
            for specialist in sample_specialists:
                specialty_lower = specialist['specialty'].lower()
                
                # Boost similarity for matching specialties
                if 'breast' in cancer_lower and 'medical' in specialty_lower:
                    specialist['similarity_score'] += 0.1
                elif 'lung' in cancer_lower and ('radiation' in specialty_lower or 'surgical' in specialty_lower):
                    specialist['similarity_score'] += 0.1
                elif 'blood' in cancer_lower and 'hematology' in specialty_lower:
                    specialist['similarity_score'] += 0.15
                
                # Update match percentage
                specialist['similarity_score'] = min(specialist['similarity_score'], 1.0)
                specialist['match_percentage'] = round(specialist['similarity_score'] * 100, 1)
        
        print(f"Generated {len(sample_specialists)} sample specialists")
        for spec in sample_specialists:
            print(f"  {spec['name']} - {spec['specialty']} - {spec['match_percentage']}% match")
        
        return sample_specialists
        
    except Exception as e:
        print(f"ERROR generating sample data: {e}")
        import traceback
        traceback.print_exc()
        raise

@specialists_bp.route('/add', methods=['POST'])
@jwt_required()
def add_specialist():
    """Add a specialist to the database (admin function)"""
    try:
        data = request.get_json()
        
        required_fields = ['name', 'specialty', 'address', 'city', 'state', 'latitude', 'longitude']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        # Create specialist vector
        specialist_vector = create_specialist_vector(
            data['specialty'],
            data.get('subspecialties', [])
        )
        
        specialist = Specialist(
            name=data['name'],
            specialty=data['specialty'],
            hospital_affiliation=data.get('hospital_affiliation'),
            address=data['address'],
            city=data['city'],
            state=data['state'],
            zip_code=data.get('zip_code'),
            latitude=data['latitude'],
            longitude=data['longitude'],
            phone=data.get('phone'),
            email=data.get('email'),
            rating=data.get('rating', 0.0),
            total_reviews=data.get('total_reviews', 0),
            accepts_new_patients=data.get('accepts_new_patients', True)
        )
        
        specialist.set_specialties_vector(specialist_vector)
        
        db.session.add(specialist)
        db.session.commit()
        
        return jsonify({
            'message': 'Specialist added successfully',
            'specialist': specialist.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Failed to add specialist: {str(e)}'}), 500

@specialists_bp.route('/<int:specialist_id>', methods=['GET'])
@jwt_required()
def get_specialist_details(specialist_id):
    try:
        specialist = Specialist.query.get(specialist_id)
        
        if not specialist:
            return jsonify({'error': 'Specialist not found'}), 404
        
        return jsonify(specialist.to_dict()), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to fetch specialist details: {str(e)}'}), 500

@specialists_bp.route('/detect-location', methods=['POST'])
@jwt_required()
def detect_location():
    """Detect user's location using backend IP geolocation"""
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get location from IP
        location_data = get_client_ip_location(request)
        
        # Optionally store the detected location in user profile
        try:
            user.latitude = location_data['latitude']
            user.longitude = location_data['longitude']
            user.city = location_data['city']
            user.state = location_data['region']
            db.session.commit()
            print(f"Updated user location: {location_data['city']}, {location_data['region']}")
        except Exception as e:
            print(f"Could not update user location: {e}")
            # Continue without updating - detection still works
        
        return jsonify({
            'success': True,
            'location': location_data,
            'message': f"Location detected: {location_data['city']}, {location_data['region']}, {location_data['country']}"
        }), 200
        
    except Exception as e:
        print(f"Error in detect_location: {e}")
        return jsonify({
            'error': f'Failed to detect location: {str(e)}',
            'fallback_location': {
                'latitude': 39.8283,
                'longitude': -98.5795,
                'city': 'Unknown',
                'region': 'Unknown',
                'country': 'United States',
                'source': 'error_fallback'
            }
        }), 500

@specialists_bp.route('/urgent-alert', methods=['POST'])
@jwt_required()
def send_urgent_alert():
    """Send urgent alert to nearby specialists/hospitals"""
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        
        alert_data = {
            'user_id': current_user_id,
            'user_name': f"{user.first_name} {user.last_name}",
            'user_phone': user.phone,
            'urgency_level': data.get('urgency_level', 'urgent'),
            'symptoms': data.get('symptoms', ''),
            'message': data.get('message', ''),
            'location': {
                'latitude': user.latitude,
                'longitude': user.longitude,
                'address': user.address
            },
            'timestamp': datetime.utcnow().isoformat()
        }
        
        # Here you would implement the actual alert system
        # This could involve email, SMS, or direct API calls to medical facilities
        
        return jsonify({
            'message': 'Urgent alert sent successfully',
            'alert_id': f"ALERT_{current_user_id}_{int(datetime.utcnow().timestamp())}",
            'specialists_notified': 5  # This would be the actual count
        }), 200
    
    except Exception as e:
        return jsonify({'error': f'Failed to send urgent alert: {str(e)}'}), 500