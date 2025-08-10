'use client';

import { useState, useEffect } from 'react';
import { withAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import apiService from '@/services/api';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';

function SupportGroupsPage() {
  const [activeTab, setActiveTab] = useState('explore');
  const [supportGroups, setSupportGroups] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [groupRides, setGroupRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRideModal, setShowRideModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupMessages, setGroupMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    loadSupportGroupsData();
  }, []);

  useEffect(() => {
    if (activeTab === 'explore') {
      loadSupportGroups();
    } else if (activeTab === 'my-groups') {
      loadMyGroups();
    } else if (activeTab === 'rides') {
      loadGroupRides();
    }
  }, [activeTab]);

  const loadSupportGroupsData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadSupportGroups(),
        loadMyGroups(),
        loadGroupRides()
      ]);
    } catch (error) {
      console.error('Error loading support groups data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSupportGroups = async () => {
    try {
      const response = await apiService.getSupportGroups();
      setSupportGroups(response.support_groups || []);
    } catch (error) {
      console.error('Error loading support groups:', error);
      toast.error('Failed to load support groups');
    }
  };

  const loadMyGroups = async () => {
    try {
      const response = await apiService.getMySupportGroups();
      setMyGroups(response.my_groups || []);
    } catch (error) {
      console.error('Error loading my groups:', error);
      toast.error('Failed to load your groups');
    }
  };

  const loadGroupRides = async () => {
    try {
      const response = await apiService.getGlobalRides();
      setGroupRides(response.available_rides || []);
    } catch (error) {
      console.error('Error loading group rides:', error);
      toast.error('Failed to load ride sharing information');
    }
  };

  const joinGroup = async (groupId) => {
    try {
      await apiService.joinSupportGroup(groupId);
      toast.success('Successfully joined the support group!');
      loadSupportGroups();
      loadMyGroups();
    } catch (error) {
      console.error('Error joining group:', error);
      toast.error('Failed to join the support group');
    }
  };

  const leaveGroup = async (groupId) => {
    try {
      await apiService.leaveSupportGroup(groupId);
      toast.success('Successfully left the support group');
      loadMyGroups();
    } catch (error) {
      console.error('Error leaving group:', error);
      toast.error('Failed to leave the support group');
    }
  };

  const createGroup = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      const groupData = {
        name: formData.get('name'),
        description: formData.get('description'),
        cancer_type: formData.get('cancer_type'),
        cancer_stage: formData.get('cancer_stage'),
        is_private: formData.get('is_private') === 'on',
        max_members: parseInt(formData.get('max_members')) || 50
      };

      await apiService.createSupportGroup(groupData);
      toast.success('Support group created successfully!');
      setShowCreateModal(false);
      loadMyGroups();
    } catch (error) {
      console.error('Error creating group:', error);
      toast.error('Failed to create support group');
    }
  };

  const requestRide = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      const rideData = {
        destination: formData.get('destination'),
        date: formData.get('date'),
        time: formData.get('time'),
        notes: formData.get('notes')
      };

      await apiService.requestRide(rideData);
      toast.success('Ride request submitted! Group members will be notified.');
      setShowRideModal(false);
      loadGroupRides();
    } catch (error) {
      console.error('Error requesting ride:', error);
      toast.error('Failed to submit ride request');
    }
  };

  const viewGroupDetails = (groupId) => {
    // Navigate to the group detail page
    window.location.href = `/support-groups/${groupId}`;
  };

  const getCancerTypeIcon = (cancerType) => {
    if (!cancerType) return '🎗️';
    
    const typeMap = {
      breast_cancer: '🎀',
      lung_cancer: '🫁',
      prostate_cancer: '💙',
      colorectal_cancer: '🩺',
      skin_cancer: '☀️',
      blood_cancer: '🩸',
      brain_cancer: '🧠',
      gynecologic_cancer: '💖'
    };
    
    return typeMap[cancerType] || '🎗️';
  };

  const tabs = [
    { id: 'explore', name: 'Explore Groups', icon: '🔍' },
    { id: 'my-groups', name: 'My Groups', icon: '👥' },
    { id: 'rides', name: 'Ride Sharing', icon: '🚗' }
  ];

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Support Groups</h1>
            <p className="mt-2 text-gray-600">
              Connect with others on similar journeys and build meaningful relationships
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary"
          >
            Create New Group
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-8">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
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

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading support groups...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Explore Groups Tab */}
            {activeTab === 'explore' && (
              <div>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Discover Support Groups</h2>
                  <p className="text-gray-600">Find groups that match your interests and journey</p>
                </div>

                {supportGroups.length === 0 ? (
                  <div className="text-center py-12">
                    <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                    </svg>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Groups Available</h3>
                    <p className="text-gray-600 mb-6">Be the first to create a support group for your community</p>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="btn-primary"
                    >
                      Create First Group
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {supportGroups.map((group) => (
                      <div key={group.id} className="card hover:shadow-lg transition-shadow">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center">
                            <span className="text-2xl mr-3">
                              {getCancerTypeIcon(group.cancer_type)}
                            </span>
                            <div>
                              <h3 className="text-lg font-semibold text-gray-900">{group.name}</h3>
                              <div className="flex items-center mt-1">
                                {group.cancer_type && (
                                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full mr-2">
                                    {group.cancer_type.replace('_', ' ')}
                                  </span>
                                )}
                                {group.cancer_stage && (
                                  <span className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded-full">
                                    {group.cancer_stage}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {group.is_private && (
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                          )}
                        </div>

                        <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                          {group.description || 'A supportive community for sharing experiences and encouragement.'}
                        </p>

                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center text-sm text-gray-500">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                            </svg>
                            {group.member_count || 0} members
                          </div>
                          <div className="text-xs text-gray-400">
                            Created {format(parseISO(group.created_at), 'MMM d, yyyy')}
                          </div>
                        </div>

                        <div className="flex space-x-2">
                          {group.is_member ? (
                            <button
                              onClick={() => leaveGroup(group.id)}
                              className="btn-outline text-red-600 border-red-300 hover:bg-red-50 flex-1"
                            >
                              Leave Group
                            </button>
                          ) : (
                            <button
                              onClick={() => joinGroup(group.id)}
                              className="btn-primary flex-1"
                            >
                              Join Group
                            </button>
                          )}
                          <button 
                            onClick={() => viewGroupDetails(group.id)}
                            className="btn-secondary"
                          >
                            View Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* My Groups Tab */}
            {activeTab === 'my-groups' && (
              <div>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">My Support Groups</h2>
                  <p className="text-gray-600">Groups you're actively participating in</p>
                </div>

                {myGroups.length === 0 ? (
                  <div className="text-center py-12">
                    <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                    </svg>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Groups Joined</h3>
                    <p className="text-gray-600 mb-6">Join support groups to connect with others and get support</p>
                    <button
                      onClick={() => setActiveTab('explore')}
                      className="btn-primary"
                    >
                      Explore Groups
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {myGroups.map((group) => (
                      <div key={group.id} className="card">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start flex-1">
                            <span className="text-3xl mr-4 mt-1">
                              {getCancerTypeIcon(group.cancer_type)}
                            </span>
                            <div className="flex-1">
                              <div className="flex items-center mb-2">
                                <h3 className="text-xl font-semibold text-gray-900 mr-3">{group.name}</h3>
                                <span className={`text-xs px-2 py-1 rounded-full ${
                                  group.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                                  group.role === 'moderator' ? 'bg-blue-100 text-blue-800' :
                                  'bg-gray-100 text-gray-800'
                                }`}>
                                  {group.role}
                                </span>
                              </div>
                              
                              <p className="text-gray-600 mb-4">
                                {group.description || 'A supportive community for sharing experiences and encouragement.'}
                              </p>
                              
                              <div className="flex items-center space-x-4 text-sm text-gray-500 mb-4">
                                <div className="flex items-center">
                                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                                  </svg>
                                  {group.member_count || 0} members
                                </div>
                                <div className="flex items-center">
                                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a4 4 0 018 0v4m-4 8V9m0 9a4 4 0 01-8 0V9" />
                                  </svg>
                                  Joined {format(parseISO(group.joined_at), 'MMM d, yyyy')}
                                </div>
                              </div>
                              
                              <div className="flex space-x-3">
                                <button 
                                  onClick={() => viewGroupDetails(group.id)}
                                  className="btn-primary"
                                >
                                  Enter Group
                                </button>
                                <button 
                                  onClick={() => viewGroupDetails(group.id)}
                                  className="btn-secondary"
                                >
                                  View Details
                                </button>
                                <button
                                  onClick={() => leaveGroup(group.id)}
                                  className="btn-outline text-red-600 border-red-300 hover:bg-red-50"
                                >
                                  Leave Group
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Ride Sharing Tab - Redirect users to group-specific rides */}
            {activeTab === 'rides' && (
              <div className="text-center py-12 bg-white rounded-lg shadow-sm border border-gray-200">
                <svg className="w-16 h-16 text-blue-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7a4 4 0 108 0 4 4 0 00-8 0zm8 8a7 7 0 11-14 0 7 7 0 0114 0z M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Ride Sharing Moved to Groups</h3>
                <p className="text-gray-600 mb-6">
                  Ride sharing is now organized within individual support groups. Join a group and visit its page to create or join rides with fellow members.
                </p>
                <div className="space-x-4">
                  <button
                    onClick={() => setActiveTab('my-groups')}
                    className="btn-primary"
                  >
                    View My Groups
                  </button>
                  <button
                    onClick={() => setActiveTab('explore')}
                    className="btn-secondary"
                  >
                    Find Groups
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Create Group Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowCreateModal(false)}></div>
              
              <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                <form onSubmit={createGroup} className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="mb-6">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">Create Support Group</h3>
                    <p className="mt-1 text-sm text-gray-600">Build a community for others on similar journeys</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Group Name *
                      </label>
                      <input
                        name="name"
                        type="text"
                        required
                        className="input-field"
                        placeholder="e.g., Breast Cancer Warriors"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        name="description"
                        rows={3}
                        className="input-field"
                        placeholder="Describe the purpose and focus of your group..."
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Cancer Type
                        </label>
                        <select name="cancer_type" className="input-field">
                          <option value="">Select type</option>
                          <option value="breast_cancer">Breast Cancer</option>
                          <option value="lung_cancer">Lung Cancer</option>
                          <option value="prostate_cancer">Prostate Cancer</option>
                          <option value="colorectal_cancer">Colorectal Cancer</option>
                          <option value="skin_cancer">Skin Cancer</option>
                          <option value="blood_cancer">Blood Cancer</option>
                          <option value="brain_cancer">Brain Cancer</option>
                          <option value="gynecologic_cancer">Gynecologic Cancer</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Stage (optional)
                        </label>
                        <select name="cancer_stage" className="input-field">
                          <option value="">Any stage</option>
                          <option value="Stage 1">Stage 1</option>
                          <option value="Stage 2">Stage 2</option>
                          <option value="Stage 3">Stage 3</option>
                          <option value="Stage 4">Stage 4</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Max Members
                      </label>
                      <input
                        name="max_members"
                        type="number"
                        min="5"
                        max="500"
                        defaultValue={50}
                        className="input-field"
                      />
                    </div>

                    <div className="flex items-center">
                      <input
                        name="is_private"
                        type="checkbox"
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label className="ml-2 block text-sm text-gray-700">
                        Private group (invitation only)
                      </label>
                    </div>
                  </div>

                  <div className="mt-6 flex space-x-3">
                    <button type="submit" className="btn-primary flex-1">
                      Create Group
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="btn-outline flex-1"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Request Ride Modal */}
        {showRideModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowRideModal(false)}></div>
              
              <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                <form onSubmit={requestRide} className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="mb-6">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">Request a Ride</h3>
                    <p className="mt-1 text-sm text-gray-600">Ask group members for a ride to your appointment</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Destination *
                      </label>
                      <input
                        name="destination"
                        type="text"
                        required
                        className="input-field"
                        placeholder="e.g., City Medical Center - Oncology Department"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Date *
                        </label>
                        <input
                          name="date"
                          type="date"
                          required
                          min={new Date().toISOString().split('T')[0]}
                          className="input-field"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Time *
                        </label>
                        <input
                          name="time"
                          type="time"
                          required
                          className="input-field"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Additional Notes
                      </label>
                      <textarea
                        name="notes"
                        rows={3}
                        className="input-field"
                        placeholder="Any additional information about your appointment or ride preferences..."
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex space-x-3">
                    <button type="submit" className="btn-primary flex-1">
                      Submit Request
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRideModal(false)}
                      className="btn-outline flex-1"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default withAuth(SupportGroupsPage);