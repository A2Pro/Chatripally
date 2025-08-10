'use client';

import { useState, useEffect } from 'react';
import { withAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import apiService from '@/services/api';
import toast from 'react-hot-toast';

function SpecialistsPage() {
  const [specialists, setSpecialists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [aiInsights, setAiInsights] = useState(null);
  const [searchParams, setSearchParams] = useState({
    latitude: null,
    longitude: null,
    screening_data: {}
  });
  const [locationPermission, setLocationPermission] = useState('prompt');
  const [locationMethod, setLocationMethod] = useState('backend'); // 'backend', 'manual'
  const [manualLocation, setManualLocation] = useState({
    address: '',
    city: '',
    state: '',
    zipCode: ''
  });
  const [locationSource, setLocationSource] = useState('');

  useEffect(() => {
    requestLocation();
  }, []);

  const requestLocation = () => {
    if (locationMethod === 'backend') {
      tryBackendLocation();
    } else {
      setLocationPermission('denied');
      setLocationMethod('manual');
    }
  };

  const tryBackendLocation = async () => {
    try {
      setLocationPermission('requesting');
      
      // Use backend IP geolocation
      const response = await apiService.detectLocation();
      
      if (response.success && response.location) {
        setSearchParams(prev => ({
          ...prev,
          latitude: response.location.latitude,
          longitude: response.location.longitude
        }));
        setLocationPermission('granted');
        setLocationMethod('backend');
        setLocationSource(response.location.source);
        toast.success(response.message || `Location detected: ${response.location.city}, ${response.location.region}`);
      } else {
        throw new Error(response.error || 'No location data received');
      }
    } catch (error) {
      console.error('Backend location detection error:', error);
      setLocationPermission('denied');
      setLocationMethod('manual');
      toast.error('Unable to detect location automatically. Please enter your location manually.');
    }
  };

  const geocodeManualLocation = async () => {
    if (!manualLocation.city || !manualLocation.state) {
      toast.error('Please enter at least city and state');
      return;
    }

    try {
      setLocationPermission('requesting');
      
      // Using a simple geocoding approach with default coordinates for major cities
      const locationString = `${manualLocation.city}, ${manualLocation.state}`;
      
      // Common US cities coordinates (in a real app, you'd use a geocoding service)
      const commonCities = {
        'new york, ny': { lat: 40.7128, lng: -74.0060 },
        'los angeles, ca': { lat: 34.0522, lng: -118.2437 },
        'chicago, il': { lat: 41.8781, lng: -87.6298 },
        'houston, tx': { lat: 29.7604, lng: -95.3698 },
        'phoenix, az': { lat: 33.4484, lng: -112.0740 },
        'philadelphia, pa': { lat: 39.9526, lng: -75.1652 },
        'san antonio, tx': { lat: 29.4241, lng: -98.4936 },
        'san diego, ca': { lat: 32.7157, lng: -117.1611 },
        'dallas, tx': { lat: 32.7767, lng: -96.7970 },
        'san jose, ca': { lat: 37.3382, lng: -121.8863 },
        'austin, tx': { lat: 30.2672, lng: -97.7431 },
        'jacksonville, fl': { lat: 30.3322, lng: -81.6557 },
        'san francisco, ca': { lat: 37.7749, lng: -122.4194 },
        'columbus, oh': { lat: 39.9612, lng: -82.9988 },
        'fort worth, tx': { lat: 32.7555, lng: -97.3308 },
        'charlotte, nc': { lat: 35.2271, lng: -80.8431 },
        'detroit, mi': { lat: 42.3314, lng: -83.0458 },
        'el paso, tx': { lat: 31.7619, lng: -106.4850 },
        'seattle, wa': { lat: 47.6062, lng: -122.3321 },
        'denver, co': { lat: 39.7392, lng: -104.9903 },
        'washington, dc': { lat: 38.9072, lng: -77.0369 },
        'boston, ma': { lat: 42.3601, lng: -71.0589 },
        'memphis, tn': { lat: 35.1495, lng: -90.0490 },
        'nashville, tn': { lat: 36.1627, lng: -86.7816 },
        'baltimore, md': { lat: 39.2904, lng: -76.6122 },
        'oklahoma city, ok': { lat: 35.4676, lng: -97.5164 },
        'portland, or': { lat: 45.5152, lng: -122.6784 },
        'las vegas, nv': { lat: 36.1699, lng: -115.1398 },
        'louisville, ky': { lat: 38.2527, lng: -85.7585 },
        'milwaukee, wi': { lat: 43.0389, lng: -87.9065 },
        'albuquerque, nm': { lat: 35.0844, lng: -106.6504 },
        'tucson, az': { lat: 32.2226, lng: -110.9747 },
        'fresno, ca': { lat: 36.7378, lng: -119.7871 },
        'sacramento, ca': { lat: 38.5816, lng: -121.4944 },
        'kansas city, mo': { lat: 39.0997, lng: -94.5786 },
        'mesa, az': { lat: 33.4152, lng: -111.8315 },
        'atlanta, ga': { lat: 33.7490, lng: -84.3880 },
        'virginia beach, va': { lat: 36.8529, lng: -75.9780 },
        'omaha, ne': { lat: 41.2524, lng: -95.9980 },
        'colorado springs, co': { lat: 38.8339, lng: -104.8214 },
        'raleigh, nc': { lat: 35.7796, lng: -78.6382 },
        'miami, fl': { lat: 25.7617, lng: -80.1918 },
        'oakland, ca': { lat: 37.8044, lng: -122.2712 },
        'minneapolis, mn': { lat: 44.9778, lng: -93.2650 },
        'tulsa, ok': { lat: 36.1540, lng: -95.9928 },
        'cleveland, oh': { lat: 41.4993, lng: -81.6944 },
        'wichita, ks': { lat: 37.6872, lng: -97.3301 },
        'arlington, tx': { lat: 32.7357, lng: -97.1081 }
      };

      const key = locationString.toLowerCase();
      const coords = commonCities[key];

      if (coords) {
        setSearchParams(prev => ({
          ...prev,
          latitude: coords.lat,
          longitude: coords.lng
        }));
        setLocationPermission('granted');
        setLocationMethod('manual');
        toast.success(`Location set to ${manualLocation.city}, ${manualLocation.state}`);
      } else {
        // Default to a central US location if city not found
        setSearchParams(prev => ({
          ...prev,
          latitude: 39.8283, // Center of US
          longitude: -98.5795
        }));
        setLocationPermission('granted');
        setLocationMethod('manual');
        toast.success(`Location set (approximate) for ${manualLocation.city}, ${manualLocation.state}`);
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      toast.error('Failed to set location. Please try again.');
    }
  };

  const searchSpecialists = async () => {
    if (!searchParams.latitude) {
      if (locationMethod === 'manual' && manualLocation.city) {
        await geocodeManualLocation();
        // Wait a bit for the geocoding to complete
        setTimeout(() => {
          if (searchParams.latitude) {
            performSearch();
          }
        }, 1000);
        return;
      } else if (locationMethod === 'backend') {
        // Try backend location detection first
        try {
          await tryBackendLocation();
          setTimeout(() => {
            if (searchParams.latitude) {
              performSearch();
            }
          }, 1000);
          return;
        } catch (error) {
          toast.error('Unable to detect your location. Please try manual entry.');
          setLocationMethod('manual');
          return;
        }
      } else {
        toast.error('Please provide your location to search for specialists');
        return;
      }
    }

    performSearch();
  };

  const performSearch = async () => {
    try {
      setLoading(true);
      
      // Backend will handle location detection if no coordinates provided
      const searchData = searchParams.latitude ? { ...searchParams } : {};
      const response = await apiService.searchSpecialists(searchData);
      setSpecialists(response.specialists || []);
      setAiInsights(response.ai_insights);
      
      // Update local coordinates if backend detected location
      if (!searchParams.latitude && response.user_location) {
        setSearchParams(prev => ({
          ...prev,
          latitude: response.user_location.latitude,
          longitude: response.user_location.longitude
        }));
        setLocationPermission('granted');
        setLocationMethod('backend');
      }
      
      if (response.specialists && response.specialists.length === 0) {
        toast.info('No specialists found in your area. Try expanding your search radius.');
      } else {
        toast.success(`Found ${response.specialists?.length || 0} specialists near you`);
      }
    } catch (error) {
      console.error('Error searching specialists:', error);
      toast.error('Failed to search for specialists');
    } finally {
      setLoading(false);
    }
  };

  const sendUrgentAlert = async () => {
    try {
      const alertData = {
        urgency_level: 'urgent',
        symptoms: 'Requesting immediate specialist consultation',
        message: 'Patient needs urgent medical attention from an oncology specialist'
      };
      
      await apiService.sendUrgentAlert(alertData);
      toast.success('Urgent alert sent to nearby specialists');
    } catch (error) {
      console.error('Error sending urgent alert:', error);
      toast.error('Failed to send urgent alert');
    }
  };

  const getSpecialtyIcon = (specialty) => {
    const specialtyLower = specialty.toLowerCase();
    if (specialtyLower.includes('oncology') || specialtyLower.includes('cancer')) {
      return '🎯';
    } else if (specialtyLower.includes('surgery')) {
      return '⚕️';
    } else if (specialtyLower.includes('radiation')) {
      return '☢️';
    } else if (specialtyLower.includes('hematology')) {
      return '🩸';
    } else {
      return '👨‍⚕️';
    }
  };

  const bookAppointment = (specialist) => {
    toast.success(`Redirecting to book appointment with ${specialist.name}...`);
    // In a real implementation, this would navigate to the appointments page
    // with the specialist pre-selected, or open a booking modal
    console.log('Book appointment with:', specialist);
  };

  const viewSpecialistProfile = (specialist) => {
    toast.info(`Viewing detailed profile for ${specialist.name}`);
    // In a real implementation, this would open a detailed profile modal
    // or navigate to a specialist profile page
    console.log('View profile for:', specialist);
  };

  const messageSpecialist = (specialist) => {
    toast.success(`Opening message thread with ${specialist.name}...`);
    // In a real implementation, this would navigate to the messages page
    // and start a conversation with the specialist
    console.log('Message specialist:', specialist);
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Find Specialists</h1>
          <p className="mt-2 text-gray-600">
            Discover oncologists and specialists matched to your specific needs
          </p>
        </div>

        {/* Location and Search Section */}
        <div className="card mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Search Parameters</h2>
          
          <div className="space-y-6">
            {/* Location Method Selection */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-3">Choose Location Method:</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    setLocationMethod('backend');
                    setLocationPermission('prompt');
                    requestLocation();
                  }}
                  className={`p-3 text-left border rounded-lg transition-colors ${
                    locationMethod === 'backend' 
                      ? 'border-blue-500 bg-blue-100 text-blue-900' 
                      : 'border-gray-300 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center mb-2">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    </svg>
                    <strong>Auto Detect</strong>
                  </div>
                  <p className="text-sm text-gray-600">Server-side location detection using your IP</p>
                </button>
                
                <button
                  onClick={() => {
                    setLocationMethod('manual');
                    setLocationPermission('denied');
                  }}
                  className={`p-3 text-left border rounded-lg transition-colors ${
                    locationMethod === 'manual' 
                      ? 'border-blue-500 bg-blue-100 text-blue-900' 
                      : 'border-gray-300 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center mb-2">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    <strong>Manual Entry</strong>
                  </div>
                  <p className="text-sm text-gray-600">Type your city and state</p>
                </button>
              </div>
            </div>

            {/* Location Status */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center">
                <svg className={`w-5 h-5 mr-3 ${
                  locationPermission === 'granted' ? 'text-green-600' : 
                  locationPermission === 'requesting' ? 'text-blue-600' : 'text-gray-600'
                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <div>
                  <p className="font-medium text-gray-900">
                    {locationPermission === 'granted' ? `Location Set (${locationMethod === 'backend' ? 'Auto Detected' : locationMethod.toUpperCase()})` :
                     locationPermission === 'requesting' ? 'Detecting Location...' :
                     'Location Required'}
                  </p>
                  <p className="text-sm text-gray-600">
                    {searchParams.latitude ? 
                      `Coordinates: ${searchParams.latitude.toFixed(4)}, ${searchParams.longitude.toFixed(4)}${locationSource ? ` (${locationSource})` : ''}` :
                      'Please set your location to search for specialists'
                    }
                  </p>
                </div>
              </div>
              
              {searchParams.latitude && (
                <div className="text-green-600 font-medium">✓ Ready</div>
              )}
            </div>

            {/* Manual Location Entry */}
            {locationMethod === 'manual' && (
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="font-medium text-gray-900 mb-4">Enter Your Location</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                      type="text"
                      placeholder="City (e.g., New York)"
                      value={manualLocation.city}
                      onChange={(e) => setManualLocation(prev => ({ ...prev, city: e.target.value }))}
                      className="input-field"
                    />
                    <input
                      type="text"
                      placeholder="State (e.g., NY)"
                      value={manualLocation.state}
                      onChange={(e) => setManualLocation(prev => ({ ...prev, state: e.target.value }))}
                      className="input-field"
                    />
                  </div>
                  <button
                    onClick={geocodeManualLocation}
                    disabled={!manualLocation.city || !manualLocation.state}
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Set Location
                  </button>
                  <div className="text-xs text-gray-500">
                    <p><strong>Supported cities:</strong> Major US cities including New York, Los Angeles, Chicago, Houston, Phoenix, Philadelphia, San Diego, Dallas, San Francisco, Austin, Seattle, Denver, Boston, Atlanta, Miami, etc.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Search Actions */}
            <div className="flex space-x-4">
              <button
                onClick={searchSpecialists}
                disabled={loading}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Searching...' : 'Find Specialists'}
              </button>
              
              <button
                onClick={sendUrgentAlert}
                className="btn-outline border-red-300 text-red-600 hover:bg-red-50"
              >
                🚨 Send Urgent Alert
              </button>
            </div>
          </div>
        </div>

        {/* AI Insights */}
        {aiInsights && (
          <div className="card mb-8 bg-blue-50 border-blue-200">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-blue-900">AI Specialist Recommendations</h3>
                <p className="text-blue-800 mt-1">{aiInsights}</p>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Searching for specialists...</p>
            </div>
          </div>
        )}

        {/* Specialists Results */}
        {!loading && specialists.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Found {specialists.length} Specialists
              </h2>
              <p className="text-gray-600">Sorted by compatibility match</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {specialists.map((specialist, index) => (
                <div key={index} className="card hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-2xl mr-4">
                        {getSpecialtyIcon(specialist.specialty)}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{specialist.name}</h3>
                        <p className="text-gray-600">{specialist.specialty}</p>
                        {specialist.rating > 0 && (
                          <div className="flex items-center mt-1">
                            <div className="flex text-yellow-400">
                              {[...Array(5)].map((_, i) => (
                                <svg key={i} className={`w-4 h-4 ${i < Math.floor(specialist.rating) ? 'fill-current' : 'text-gray-300'}`} viewBox="0 0 20 20">
                                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                </svg>
                              ))}
                            </div>
                            <span className="ml-1 text-sm text-gray-600">({specialist.rating.toFixed(1)})</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="flex items-center text-sm text-green-600 mb-2">
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {specialist.match_percentage}% Match
                      </div>
                      {specialist.similarity_score && (
                        <p className="text-xs text-gray-500">
                          AI Match Score: {(specialist.similarity_score * 100).toFixed(0)}%
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center text-gray-600">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span className="text-sm">{specialist.address}</span>
                    </div>
                    
                    {specialist.phone && (
                      <div className="flex items-center text-gray-600">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        <span className="text-sm">{specialist.phone}</span>
                      </div>
                    )}
                    
                    {specialist.website && (
                      <div className="flex items-center text-gray-600">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9" />
                        </svg>
                        <a href={specialist.website} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:text-blue-500">
                          Visit Website
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex space-x-3">
                    <button 
                      onClick={() => bookAppointment(specialist)}
                      className="btn-primary flex-1"
                    >
                      Book Appointment
                    </button>
                    <button 
                      onClick={() => viewSpecialistProfile(specialist)}
                      className="btn-secondary"
                    >
                      View Profile
                    </button>
                    <button 
                      onClick={() => messageSpecialist(specialist)}
                      className="btn-outline px-3"
                      title="Message Specialist"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No Results */}
        {!loading && specialists.length === 0 && searchParams.latitude && (
          <div className="text-center py-12">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Specialists Found</h3>
            <p className="text-gray-600 mb-6">
              We couldn't find any specialists in your area. Try expanding your search or contact us for assistance.
            </p>
            <div className="space-x-4">
              <button onClick={searchSpecialists} className="btn-primary">
                Search Again
              </button>
              <button className="btn-outline">
                Contact Support
              </button>
            </div>
          </div>
        )}

        {/* Call to Action */}
        {!loading && !searchParams.latitude && (
          <div className="text-center py-12">
            <svg className="w-16 h-16 text-blue-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Find Specialists Near You</h3>
            <p className="text-gray-600 mb-6">
              Share your location or enter your address to discover oncologists and specialists matched to your needs.
            </p>
            <button onClick={requestLocation} className="btn-primary">
              Get Started
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default withAuth(SpecialistsPage);