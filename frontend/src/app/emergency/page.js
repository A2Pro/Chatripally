'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import apiService from '@/services/api';
import toast from 'react-hot-toast';

export default function EmergencyPage() {
  const { user } = useAuth();
  const [emergencyType, setEmergencyType] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [message, setMessage] = useState('');
  const [urgency, setUrgency] = useState('high');
  const [contacting, setContacting] = useState(false);

  const handleEmergencyChat = async (e) => {
    e.preventDefault();
    
    try {
      setContacting(true);
      
      const emergencyData = {
        urgency,
        symptoms,
        message: message || `Emergency assistance needed: ${emergencyType}`
      };

      await apiService.startEmergencyChat(emergencyData);
      toast.success('Emergency services contacted! Help is on the way.');
      
      // Reset form
      setEmergencyType('');
      setSymptoms('');
      setMessage('');
      
    } catch (error) {
      console.error('Error contacting emergency services:', error);
      toast.error('Failed to contact emergency services. Please call 911.');
    } finally {
      setContacting(false);
    }
  };

  const emergencyContacts = [
    {
      name: "911 Emergency Services",
      number: "911",
      description: "Life-threatening emergencies",
      color: "bg-red-600"
    },
    {
      name: "National Cancer Institute",
      number: "1-800-4-CANCER",
      description: "Cancer information and support",
      color: "bg-blue-600"
    },
    {
      name: "American Cancer Society",
      number: "1-800-227-2345",
      description: "24/7 cancer helpline",
      color: "bg-green-600"
    },
    {
      name: "CancerCare Helpline",
      number: "1-800-813-4673",
      description: "Free counseling and support",
      color: "bg-purple-600"
    }
  ];

  const warningSigns = [
    "Severe chest pain or difficulty breathing",
    "High fever (over 100.4°F/38°C)",
    "Severe bleeding that won't stop",
    "Loss of consciousness or confusion",
    "Severe allergic reactions",
    "Signs of stroke (face drooping, arm weakness, speech difficulty)",
    "Severe pain that won't respond to medication",
    "Difficulty swallowing or severe throat swelling"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-white">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-red-800 mb-2">Emergency Medical Support</h1>
          <p className="text-lg text-red-600">Immediate help when you need it most</p>
        </div>

        {/* Emergency Alert */}
        <div className="bg-red-100 border-l-4 border-red-500 p-4 mb-8">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">
                <strong>Life-threatening emergencies:</strong> Call 911 immediately. 
                This platform is for urgent but non-life-threatening medical concerns.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Emergency Contact Form */}
          <div className="card bg-white">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Emergency Medical Chat</h2>
            <p className="text-gray-600 mb-6">Connect with emergency medical professionals immediately</p>
            
            <form onSubmit={handleEmergencyChat} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type of Emergency *
                </label>
                <select
                  value={emergencyType}
                  onChange={(e) => setEmergencyType(e.target.value)}
                  required
                  className="input-field"
                >
                  <option value="">Select emergency type</option>
                  <option value="severe_pain">Severe Pain</option>
                  <option value="fever_chills">High Fever/Chills</option>
                  <option value="breathing_difficulty">Breathing Difficulty</option>
                  <option value="nausea_vomiting">Severe Nausea/Vomiting</option>
                  <option value="infection_signs">Signs of Infection</option>
                  <option value="medication_reaction">Medication Reaction</option>
                  <option value="treatment_side_effects">Severe Treatment Side Effects</option>
                  <option value="other">Other Emergency</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Symptoms *
                </label>
                <textarea
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  required
                  rows={4}
                  className="input-field"
                  placeholder="Describe your symptoms in detail..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Additional Information
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  className="input-field"
                  placeholder="Any additional information that might be relevant..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Urgency Level
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value)}
                  className="input-field"
                >
                  <option value="high">High - Need immediate attention</option>
                  <option value="urgent">Urgent - Within 1 hour</option>
                  <option value="emergency">Emergency - Life threatening</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={contacting}
                className="btn-primary w-full py-3 bg-red-600 hover:bg-red-700"
              >
                {contacting ? 'Contacting Emergency Services...' : 'Contact Emergency Medical Team'}
              </button>
            </form>

            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h3 className="font-medium text-blue-900 mb-2">What to Expect:</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Response within 2 minutes</li>
                <li>• Licensed medical professionals</li>
                <li>• Available 24/7</li>
                <li>• Direct connection to local emergency services if needed</li>
              </ul>
            </div>
          </div>

          {/* Emergency Resources */}
          <div className="space-y-6">
            {/* Emergency Contacts */}
            <div className="card">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Emergency Contacts</h2>
              <div className="space-y-3">
                {emergencyContacts.map((contact, index) => (
                  <div key={index} className="flex items-center p-3 border border-gray-200 rounded-lg">
                    <div className={`w-3 h-3 ${contact.color} rounded-full mr-3`}></div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{contact.name}</h3>
                      <p className="text-sm text-gray-600">{contact.description}</p>
                    </div>
                    <a
                      href={`tel:${contact.number}`}
                      className="btn-primary text-sm px-4 py-2"
                    >
                      {contact.number}
                    </a>
                  </div>
                ))}
              </div>
            </div>

            {/* Warning Signs */}
            <div className="card bg-yellow-50 border-yellow-200">
              <h2 className="text-xl font-bold text-yellow-800 mb-4">When to Call 911</h2>
              <p className="text-yellow-700 mb-4">
                Call 911 immediately if you experience any of these symptoms:
              </p>
              <ul className="space-y-2">
                {warningSigns.map((sign, index) => (
                  <li key={index} className="flex items-start">
                    <svg className="w-4 h-4 text-red-500 mr-2 mt-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <span className="text-sm text-yellow-800">{sign}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* User Location */}
            {user && (
              <div className="card">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Your Information</h2>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Name:</span> {user.first_name} {user.last_name}
                  </div>
                  <div>
                    <span className="font-medium">Phone:</span> {user.phone || 'Not provided'}
                  </div>
                  <div>
                    <span className="font-medium">Address:</span> {user.address ? `${user.address}, ${user.city}, ${user.state} ${user.zip_code}` : 'Not provided'}
                  </div>
                </div>
                <div className="mt-4">
                  <a
                    href="/profile"
                    className="text-blue-600 hover:text-blue-500 text-sm font-medium"
                  >
                    Update Emergency Information →
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Return Link */}
        <div className="text-center mt-8">
          <a
            href={user ? "/dashboard" : "/"}
            className="text-blue-600 hover:text-blue-500 font-medium"
          >
            ← Return to {user ? "Dashboard" : "Home"}
          </a>
        </div>
      </div>
    </div>
  );
}