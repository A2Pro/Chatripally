'use client';

import { useState, useEffect } from 'react';
import { withAuth, useAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import apiService from '@/services/api';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('personal');
  const [loading, setLoading] = useState(true);
  const [personalLoading, setPersonalLoading] = useState(false);
  const [medicalLoading, setMedicalLoading] = useState(false);
  const [profile, setProfile] = useState(null);
  const [medicalProfile, setMedicalProfile] = useState(null);

  const { register: registerPersonal, handleSubmit: handlePersonalSubmit, formState: { errors: personalErrors }, setValue: setPersonalValue } = useForm();
  const { register: registerMedical, handleSubmit: handleMedicalSubmit, formState: { errors: medicalErrors }, setValue: setMedicalValue } = useForm();

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      setLoading(true);
      const [profileData, medicalData] = await Promise.all([
        apiService.getProfile(),
        apiService.getMedicalProfile().catch(() => null)
      ]);

      setProfile(profileData);
      setMedicalProfile(medicalData);

      // Set form values
      Object.keys(profileData).forEach(key => {
        if (key === 'date_of_birth' && profileData[key]) {
          setPersonalValue(key, profileData[key].split('T')[0]);
        } else {
          setPersonalValue(key, profileData[key] || '');
        }
      });

      if (medicalData) {
        Object.keys(medicalData).forEach(key => {
          if (key === 'diagnosis_date' && medicalData[key]) {
            setMedicalValue(key, medicalData[key].split('T')[0]);
          } else {
            setMedicalValue(key, medicalData[key] || '');
          }
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      toast.error('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const onPersonalSubmit = async (data) => {
    try {
      setPersonalLoading(true);
      const response = await apiService.updateProfile(data);
      setProfile(response.user);
      updateUser(response.user);
      toast.success('Personal information updated successfully');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    } finally {
      setPersonalLoading(false);
    }
  };

  const onMedicalSubmit = async (data) => {
    try {
      setMedicalLoading(true);
      const response = await apiService.saveMedicalProfile(data);
      setMedicalProfile(response.medical_profile);
      toast.success('Medical profile updated successfully');
    } catch (error) {
      console.error('Error updating medical profile:', error);
      toast.error('Failed to update medical profile');
    } finally {
      setMedicalLoading(false);
    }
  };

  const tabs = [
    { id: 'personal', name: 'Personal Information', icon: '👤' },
    { id: 'medical', name: 'Medical Profile', icon: '🏥' },
    { id: 'security', name: 'Security', icon: '🔐' },
  ];

  const cancerTypes = [
    'breast_cancer', 'lung_cancer', 'prostate_cancer', 'colorectal_cancer',
    'skin_cancer', 'blood_cancer', 'brain_cancer', 'gynecologic_cancer'
  ];

  const cancerStages = ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4'];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading profile...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
          <p className="mt-2 text-gray-600">Manage your personal and medical information</p>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-8">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Personal Information Tab */}
        {activeTab === 'personal' && (
          <div className="card">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Personal Information</h2>
            <form onSubmit={handlePersonalSubmit(onPersonalSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    First Name
                  </label>
                  <input
                    {...registerPersonal('first_name', { required: 'First name is required' })}
                    type="text"
                    className="input-field"
                  />
                  {personalErrors.first_name && (
                    <p className="mt-1 text-sm text-red-600">{personalErrors.first_name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Last Name
                  </label>
                  <input
                    {...registerPersonal('last_name', { required: 'Last name is required' })}
                    type="text"
                    className="input-field"
                  />
                  {personalErrors.last_name && (
                    <p className="mt-1 text-sm text-red-600">{personalErrors.last_name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={profile?.email || ''}
                    disabled
                    className="input-field bg-gray-50 text-gray-500"
                  />
                  <p className="mt-1 text-sm text-gray-500">Email cannot be changed</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    {...registerPersonal('phone')}
                    type="tel"
                    className="input-field"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date of Birth
                  </label>
                  <input
                    {...registerPersonal('date_of_birth')}
                    type="date"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Address
                </label>
                <input
                  {...registerPersonal('address')}
                  type="text"
                  className="input-field"
                  placeholder="123 Main St"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    City
                  </label>
                  <input
                    {...registerPersonal('city')}
                    type="text"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    State
                  </label>
                  <input
                    {...registerPersonal('state')}
                    type="text"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ZIP Code
                  </label>
                  <input
                    {...registerPersonal('zip_code')}
                    type="text"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={personalLoading}
                  className="btn-primary"
                >
                  {personalLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Medical Profile Tab */}
        {activeTab === 'medical' && (
          <div className="card">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Medical Profile</h2>
            <p className="text-gray-600 mb-6">
              This information helps us provide personalized recommendations and match you with the right specialists.
            </p>
            
            <form onSubmit={handleMedicalSubmit(onMedicalSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cancer Type
                  </label>
                  <select
                    {...registerMedical('cancer_type')}
                    className="input-field"
                  >
                    <option value="">Select cancer type</option>
                    {cancerTypes.map(type => (
                      <option key={type} value={type}>
                        {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cancer Stage
                  </label>
                  <select
                    {...registerMedical('cancer_stage')}
                    className="input-field"
                  >
                    <option value="">Select stage</option>
                    {cancerStages.map(stage => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Diagnosis Date
                  </label>
                  <input
                    {...registerMedical('diagnosis_date')}
                    type="date"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Treatment History
                </label>
                <textarea
                  {...registerMedical('treatment_history')}
                  rows={4}
                  className="input-field"
                  placeholder="Please describe your treatment history, including surgeries, chemotherapy, radiation, etc."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Medications
                </label>
                <textarea
                  {...registerMedical('medications')}
                  rows={3}
                  className="input-field"
                  placeholder="List your current medications and dosages"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Allergies
                </label>
                <textarea
                  {...registerMedical('allergies')}
                  rows={3}
                  className="input-field"
                  placeholder="List any known allergies or adverse reactions"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Family History
                </label>
                <textarea
                  {...registerMedical('family_history')}
                  rows={3}
                  className="input-field"
                  placeholder="Describe any family history of cancer or other relevant conditions"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Risk Factors
                </label>
                <textarea
                  {...registerMedical('risk_factors')}
                  rows={3}
                  className="input-field"
                  placeholder="List any known risk factors (smoking history, environmental exposures, etc.)"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start">
                  <svg className="w-5 h-5 text-blue-600 mr-3 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <h3 className="text-sm font-medium text-blue-800">Privacy Notice</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      Your medical information is encrypted and secure. This data is only used to provide personalized recommendations and match you with appropriate specialists.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={medicalLoading}
                  className="btn-primary"
                >
                  {medicalLoading ? 'Saving...' : 'Save Medical Profile'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Security Tab */}
        {activeTab === 'security' && (
          <div className="card">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Security Settings</h2>
            
            <div className="space-y-8">
              {/* Change Password */}
              <div className="border-b border-gray-200 pb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Change Password</h3>
                <p className="text-gray-600 mb-4">Update your password to keep your account secure.</p>
                <button className="btn-secondary">
                  Change Password
                </button>
              </div>

              {/* Account Status */}
              <div className="border-b border-gray-200 pb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Account Status</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-900 font-medium">Email Verification</p>
                    <p className="text-gray-600">Your email address is verified</p>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Verified
                  </span>
                </div>
              </div>

              {/* Account Actions */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Account Actions</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-900 font-medium">Download Your Data</p>
                      <p className="text-gray-600">Get a copy of all your data</p>
                    </div>
                    <button className="btn-outline">
                      Download
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-900 font-medium">Deactivate Account</p>
                      <p className="text-gray-600">Temporarily disable your account</p>
                    </div>
                    <button className="btn-outline text-red-600 border-red-300 hover:bg-red-50">
                      Deactivate
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default withAuth(ProfilePage);