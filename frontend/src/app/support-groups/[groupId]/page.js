'use client';

import { useState, useEffect } from 'react';
import { withAuth, useAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import apiService from '@/services/api';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import { useParams, useRouter } from 'next/navigation';

function GroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const groupId = params.groupId;

  const [group, setGroup] = useState(null);
  const [activeTab, setActiveTab] = useState('messages');
  const [members, setMembers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [groupRides, setGroupRides] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreateRideModal, setShowCreateRideModal] = useState(false);
  const [showJoinRideModal, setShowJoinRideModal] = useState(false);
  const [selectedRide, setSelectedRide] = useState(null);

  useEffect(() => {
    if (groupId) {
      loadGroupData();
    }
  }, [groupId]);

  const loadGroupData = async () => {
    try {
      setLoading(true);
      
      // Load group details, messages, members, and rides
      const [messagesData, membersData] = await Promise.all([
        apiService.getGroupMessages(groupId),
        apiService.getGroupMembers(groupId),
      ]);

      setMessages(messagesData.messages || []);
      setMembers(membersData.members || []);
      
      // Get group info from the members data or fetch separately
      if (membersData.members?.length > 0) {
        setGroup({
          id: groupId,
          name: 'Support Group', // This should come from a separate API call
          member_count: membersData.members.length
        });
      }

      // Load group-specific rides
      loadGroupRides();
    } catch (error) {
      console.error('Error loading group data:', error);
      toast.error('Failed to load group data');
    } finally {
      setLoading(false);
    }
  };

  const loadGroupRides = async () => {
    try {
      const response = await apiService.getGroupRides(groupId);
      setGroupRides(response.rides || []);
    } catch (error) {
      console.error('Error loading group rides:', error);
      toast.error('Failed to load rides');
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      await apiService.sendGroupMessage(groupId, { content: newMessage });
      setNewMessage('');
      
      // Reload messages
      const response = await apiService.getGroupMessages(groupId);
      setMessages(response.messages || []);
      toast.success('Message sent successfully');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    }
  };

  const createRide = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      const rideData = {
        destination: formData.get('destination'),
        ride_date: `${formData.get('date')}T${formData.get('time')}:00`,
        total_seats: parseInt(formData.get('total_seats')),
        notes: formData.get('notes') || ''
      };

      await apiService.createGroupRide(groupId, rideData);
      setShowCreateRideModal(false);
      loadGroupRides(); // Reload rides
      toast.success('Ride created successfully! Group members will be notified.');
    } catch (error) {
      console.error('Error creating ride:', error);
      toast.error('Failed to create ride');
    }
  };

  const joinRide = async (ride) => {
    if (ride.available_seats <= 0) {
      toast.error('This ride is full');
      return;
    }

    try {
      await apiService.joinGroupRide(groupId, ride.id);
      loadGroupRides(); // Reload rides to get updated data
      toast.success('Successfully joined the ride!');
      setShowJoinRideModal(false);
      setSelectedRide(null);
    } catch (error) {
      console.error('Error joining ride:', error);
      toast.error('Failed to join ride');
    }
  };

  const leaveRide = async (ride) => {
    try {
      await apiService.leaveGroupRide(groupId, ride.id);
      loadGroupRides(); // Reload rides to get updated data
      toast.success('Left the ride successfully');
    } catch (error) {
      console.error('Error leaving ride:', error);
      toast.error('Failed to leave ride');
    }
  };

  const isUserInRide = (ride, currentUserId) => {
    return ride.participants.some(p => p.user_id === currentUserId);
  };

  const tabs = [
    { id: 'messages', name: 'Messages', icon: '💬' },
    { id: 'rides', name: 'Ride Sharing', icon: '🚗' },
    { id: 'members', name: 'Members', icon: '👥' }
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading group...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <button
              onClick={() => router.back()}
              className="btn-outline mr-4 px-3 py-2"
            >
              ← Back
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {group?.name || 'Support Group'}
              </h1>
              <p className="mt-2 text-gray-600">
                {members.length} members • Private group discussions and ride sharing
              </p>
            </div>
          </div>
          
          {activeTab === 'rides' && (
            <button
              onClick={() => setShowCreateRideModal(true)}
              className="btn-primary"
            >
              Create Ride
            </button>
          )}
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

        {/* Messages Tab */}
        {activeTab === 'messages' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="h-[500px] flex flex-col">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.length === 0 ? (
                  <div className="text-center py-12">
                    <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No messages yet</h3>
                    <p className="text-gray-600">Start the conversation with your group members</p>
                  </div>
                ) : (
                  messages.slice().reverse().map((message) => (
                    <div key={message.id} className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-medium text-blue-600">
                          {message.sender?.first_name?.[0] || 'U'}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <p className="text-sm font-medium text-gray-900">
                            {message.sender ? `${message.sender.first_name} ${message.sender.last_name}` : 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {format(parseISO(message.created_at), 'MMM d, h:mm a')}
                          </p>
                        </div>
                        <p className="text-gray-700">{message.content}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Message Input */}
              <div className="border-t border-gray-200 p-4">
                <form onSubmit={sendMessage} className="flex space-x-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message to the group..."
                    className="flex-1 input-field"
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="btn-primary px-6 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Send
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Rides Tab */}
        {activeTab === 'rides' && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Group Ride Sharing</h2>
              <p className="text-gray-600">Coordinate rides to medical appointments with group members</p>
            </div>

            {groupRides.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow-sm border border-gray-200">
                <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7a4 4 0 108 0 4 4 0 00-8 0zm8 8a7 7 0 11-14 0 7 7 0 0114 0z M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No rides scheduled</h3>
                <p className="text-gray-600 mb-6">Be the first to create a ride for this group</p>
                <button
                  onClick={() => setShowCreateRideModal(true)}
                  className="btn-primary"
                >
                  Create First Ride
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {groupRides.map((ride) => (
                  <div key={ride.id} className="card">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{ride.destination}</h3>
                        <p className="text-gray-600">by {ride.driver_name}</p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          ride.available_seats > 0 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {ride.available_seats > 0 ? 'Available' : 'Full'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-gray-600">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a4 4 0 018 0v4m-4 8V9m0 9a4 4 0 01-8 0V9" />
                        </svg>
                        <span className="text-sm">{format(parseISO(ride.ride_date), 'MMM d, yyyy h:mm a')}</span>
                      </div>
                      
                      <div className="flex items-center text-gray-600">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                        </svg>
                        <span className="text-sm">
                          {ride.occupied_seats}/{ride.total_seats} seats occupied 
                          ({ride.available_seats} available)
                        </span>
                      </div>
                    </div>

                    {ride.notes && (
                      <div className="bg-gray-50 rounded-lg p-3 mb-4">
                        <p className="text-sm text-gray-700">{ride.notes}</p>
                      </div>
                    )}

                    {/* Participants */}
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Participants:</h4>
                      <div className="space-y-1">
                        {ride.participants.map((participant, index) => (
                          <div key={index} className="flex items-center text-sm">
                            <span className={`inline-block w-2 h-2 rounded-full mr-2 ${
                              participant.role === 'driver' ? 'bg-blue-500' : 'bg-green-500'
                            }`}></span>
                            <span className="text-gray-700">
                              {participant.user_name} 
                              <span className="text-gray-500 ml-1">({participant.role})</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex space-x-3">
                      {isUserInRide(ride, user?.id) ? (
                        <button
                          onClick={() => leaveRide(ride)}
                          className="btn-outline text-red-600 border-red-300 hover:bg-red-50 flex-1"
                        >
                          Leave Ride
                        </button>
                      ) : ride.available_seats > 0 ? (
                        <button
                          onClick={() => joinRide(ride)}
                          className="btn-primary flex-1"
                        >
                          Join Ride
                        </button>
                      ) : (
                        <button
                          disabled
                          className="btn-outline flex-1 opacity-50 cursor-not-allowed"
                        >
                          Ride Full
                        </button>
                      )}
                      <button className="btn-secondary">
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Members Tab */}
        {activeTab === 'members' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Group Members</h2>
              <p className="text-gray-600">{members.length} members in this support group</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {members.map((member) => (
                <div key={member.user_id} className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mr-4">
                    <span className="text-sm font-medium text-blue-600">
                      {member.name?.split(' ').map(n => n[0]).join('') || 'U'}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-gray-900">{member.name}</h3>
                    <p className="text-xs text-gray-600 capitalize">{member.role}</p>
                    {member.is_current_user && (
                      <span className="text-xs text-blue-600">(You)</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-400">
                    {format(parseISO(member.joined_at), 'MMM d')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Create Ride Modal */}
        {showCreateRideModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowCreateRideModal(false)}></div>
              
              <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                <form onSubmit={createRide} className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="mb-6">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">Create Group Ride</h3>
                    <p className="mt-1 text-sm text-gray-600">Offer a ride to your group members</p>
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
                        Total Seats Available *
                      </label>
                      <select name="total_seats" required className="input-field">
                        <option value="">Select number of seats</option>
                        <option value="2">2 seats (1 passenger)</option>
                        <option value="3">3 seats (2 passengers)</option>
                        <option value="4">4 seats (3 passengers)</option>
                        <option value="5">5 seats (4 passengers)</option>
                        <option value="6">6 seats (5 passengers)</option>
                        <option value="7">7 seats (6 passengers)</option>
                      </select>
                      <p className="text-xs text-gray-500 mt-1">
                        Includes driver seat. Available passenger seats = Total - 1
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Additional Notes
                      </label>
                      <textarea
                        name="notes"
                        rows={3}
                        className="input-field"
                        placeholder="Any additional information about the trip..."
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex space-x-3">
                    <button type="submit" className="btn-primary flex-1">
                      Create Ride
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateRideModal(false)}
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

export default withAuth(GroupDetailPage);