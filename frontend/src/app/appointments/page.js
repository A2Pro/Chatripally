'use client';

import { useState, useEffect } from 'react';
import { withAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import apiService from '@/services/api';
import toast from 'react-hot-toast';
import { format, parseISO, isAfter, isBefore, addDays } from 'date-fns';

function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);

  useEffect(() => {
    loadAppointments();
  }, [activeTab]);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const params = {};
      
      if (activeTab === 'upcoming') {
        params.status = 'scheduled,confirmed';
      } else if (activeTab === 'past') {
        params.status = 'completed';
      } else if (activeTab === 'cancelled') {
        params.status = 'cancelled';
      }

      const response = await apiService.getMyAppointments(params);
      
      // Filter by date for upcoming/past
      let filteredAppointments = response.appointments || [];
      const now = new Date();
      
      if (activeTab === 'upcoming') {
        filteredAppointments = filteredAppointments.filter(apt => 
          isAfter(parseISO(apt.appointment_date), now)
        );
      } else if (activeTab === 'past') {
        filteredAppointments = filteredAppointments.filter(apt => 
          isBefore(parseISO(apt.appointment_date), now)
        );
      }

      setAppointments(filteredAppointments);
    } catch (error) {
      console.error('Error loading appointments:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const cancelAppointment = async (appointmentId, reason = '') => {
    try {
      await apiService.cancelAppointment(appointmentId, reason);
      toast.success('Appointment cancelled successfully');
      loadAppointments();
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      toast.error('Failed to cancel appointment');
    }
  };

  const rescheduleAppointment = async (appointmentId, newDate) => {
    try {
      await apiService.rescheduleAppointment(appointmentId, newDate);
      toast.success('Appointment rescheduled successfully');
      setShowRescheduleModal(false);
      setSelectedAppointment(null);
      loadAppointments();
    } catch (error) {
      console.error('Error rescheduling appointment:', error);
      toast.error('Failed to reschedule appointment');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'urgent': return 'text-red-600';
      case 'emergency': return 'text-red-800 font-bold';
      default: return 'text-gray-600';
    }
  };

  const tabs = [
    { id: 'upcoming', name: 'Upcoming', count: appointments.length },
    { id: 'past', name: 'Past', count: 0 },
    { id: 'cancelled', name: 'Cancelled', count: 0 }
  ];

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Appointments</h1>
            <p className="mt-2 text-gray-600">Manage your medical appointments</p>
          </div>
          <button
            onClick={() => setShowBookingModal(true)}
            className="btn-primary"
          >
            Book New Appointment
          </button>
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
                {tab.name}
                {tab.count > 0 && (
                  <span className={`ml-2 py-0.5 px-2 rounded-full text-xs ${
                    activeTab === tab.id ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading appointments...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Appointments List */}
            {appointments.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a4 4 0 018 0v4m-4 8V9m0 4h.01M16 7h2a4 4 0 014 4v8a4 4 0 01-4 4H6a4 4 0 01-4-4v-8a4 4 0 014-4h2" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No {activeTab} appointments
                </h3>
                <p className="text-gray-600 mb-6">
                  {activeTab === 'upcoming' 
                    ? "You don't have any upcoming appointments scheduled."
                    : `No ${activeTab} appointments found.`
                  }
                </p>
                {activeTab === 'upcoming' && (
                  <button
                    onClick={() => setShowBookingModal(true)}
                    className="btn-primary"
                  >
                    Schedule Your First Appointment
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {appointments.map((appointment) => (
                  <div key={appointment.id} className="card hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 mr-3">
                            {appointment.specialist?.name || 'Specialist Consultation'}
                          </h3>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                            {appointment.status}
                          </span>
                          {appointment.urgency_level !== 'normal' && (
                            <span className={`ml-2 text-xs font-medium ${getUrgencyColor(appointment.urgency_level)}`}>
                              {appointment.urgency_level.toUpperCase()}
                            </span>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div className="space-y-2">
                            <div className="flex items-center text-gray-600">
                              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              </svg>
                              <span className="text-sm">
                                {appointment.specialist?.specialty || appointment.appointment_type}
                              </span>
                            </div>
                            
                            <div className="flex items-center text-gray-600">
                              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a4 4 0 018 0v4m-4 8V9m0 9a4 4 0 01-8 0V9" />
                              </svg>
                              <span className="text-sm">
                                {format(parseISO(appointment.appointment_date), 'EEEE, MMMM d, yyyy')}
                              </span>
                            </div>
                            
                            <div className="flex items-center text-gray-600">
                              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="text-sm">
                                {format(parseISO(appointment.appointment_date), 'h:mm a')}
                              </span>
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            {appointment.specialist?.address && (
                              <div className="flex items-start text-gray-600">
                                <svg className="w-4 h-4 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                </svg>
                                <span className="text-sm">{appointment.specialist.address}</span>
                              </div>
                            )}
                            
                            {appointment.specialist?.phone && (
                              <div className="flex items-center text-gray-600">
                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                </svg>
                                <span className="text-sm">{appointment.specialist.phone}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {appointment.notes && (
                          <div className="bg-gray-50 rounded-lg p-3 mb-4">
                            <p className="text-sm text-gray-700">{appointment.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    {activeTab === 'upcoming' && (
                      <div className="flex space-x-3 mt-4 pt-4 border-t border-gray-100">
                        <button
                          onClick={() => {
                            setSelectedAppointment(appointment);
                            setShowRescheduleModal(true);
                          }}
                          className="btn-secondary flex-1"
                        >
                          Reschedule
                        </button>
                        <button className="btn-outline flex-1">
                          View Details
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Are you sure you want to cancel this appointment?')) {
                              cancelAppointment(appointment.id, 'Cancelled by patient');
                            }
                          }}
                          className="btn-outline text-red-600 border-red-300 hover:bg-red-50 flex-1"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {activeTab === 'past' && (
                      <div className="flex space-x-3 mt-4 pt-4 border-t border-gray-100">
                        <button className="btn-secondary flex-1">
                          View Summary
                        </button>
                        <button className="btn-outline flex-1">
                          Book Follow-up
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Booking Modal */}
        {showBookingModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowBookingModal(false)}></div>
              
              <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                      <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                        Book New Appointment
                      </h3>
                      <p className="text-gray-600 mb-4">
                        To book an appointment, please first find a specialist through our specialist search feature.
                      </p>
                      <div className="space-y-3">
                        <button
                          onClick={() => {
                            setShowBookingModal(false);
                            window.location.href = '/specialists';
                          }}
                          className="btn-primary w-full"
                        >
                          Find Specialists
                        </button>
                        <button
                          onClick={() => setShowBookingModal(false)}
                          className="btn-outline w-full"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Reschedule Modal */}
        {showRescheduleModal && selectedAppointment && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowRescheduleModal(false)}></div>
              
              <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                      <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                        Reschedule Appointment
                      </h3>
                      <p className="text-gray-600 mb-4">
                        Current appointment: {format(parseISO(selectedAppointment.appointment_date), 'EEEE, MMMM d, yyyy \'at\' h:mm a')}
                      </p>
                      
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.target);
                        const newDate = formData.get('newDate');
                        const newTime = formData.get('newTime');
                        
                        if (newDate && newTime) {
                          const dateTime = new Date(`${newDate}T${newTime}`).toISOString();
                          rescheduleAppointment(selectedAppointment.id, dateTime);
                        }
                      }} className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            New Date
                          </label>
                          <input
                            name="newDate"
                            type="date"
                            min={format(addDays(new Date(), 1), 'yyyy-MM-dd')}
                            required
                            className="input-field"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            New Time
                          </label>
                          <select name="newTime" required className="input-field">
                            <option value="">Select time</option>
                            <option value="09:00">9:00 AM</option>
                            <option value="10:00">10:00 AM</option>
                            <option value="11:00">11:00 AM</option>
                            <option value="13:00">1:00 PM</option>
                            <option value="14:00">2:00 PM</option>
                            <option value="15:00">3:00 PM</option>
                            <option value="16:00">4:00 PM</option>
                          </select>
                        </div>
                        
                        <div className="flex space-x-3 pt-4">
                          <button type="submit" className="btn-primary flex-1">
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowRescheduleModal(false)}
                            className="btn-outline flex-1"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    </div>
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

export default withAuth(AppointmentsPage);