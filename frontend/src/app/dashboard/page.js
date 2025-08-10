'use client';

import { useState, useEffect } from 'react';
import { withAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import apiService from '@/services/api';
import Link from 'next/link';

function DashboardPage() {
  const [stats, setStats] = useState({
    upcomingAppointments: [],
    recentScreenings: [],
    personalizedArticles: [],
    supportGroups: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      const [appointments, screeningHistory, articles] = await Promise.all([
        apiService.getUpcomingAppointments().catch(() => ({ upcoming_appointments: [] })),
        apiService.getScreeningHistory().catch(() => ({ screening_history: [] })),
        apiService.getPersonalizedArticles().catch(() => ({ personalized_articles: [] }))
      ]);

      setStats({
        upcomingAppointments: appointments.upcoming_appointments || [],
        recentScreenings: screeningHistory.screening_history?.slice(0, 3) || [],
        personalizedArticles: articles.personalized_articles?.slice(0, 4) || [],
        supportGroups: []
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      name: 'Take Health Screening',
      description: 'Complete a comprehensive health assessment',
      href: '/screening',
      icon: (
        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bgColor: 'bg-blue-50 hover:bg-blue-100',
      textColor: 'text-blue-600'
    },
    {
      name: 'Find Specialists',
      description: 'Search for oncologists near you',
      href: '/specialists',
      icon: (
        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      bgColor: 'bg-green-50 hover:bg-green-100',
      textColor: 'text-green-600'
    },
    {
      name: 'Emergency Chat',
      description: 'Get immediate medical support',
      href: '/emergency',
      icon: (
        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      ),
      bgColor: 'bg-red-50 hover:bg-red-100',
      textColor: 'text-red-600'
    },
    {
      name: 'Join Support Groups',
      description: 'Connect with others on similar journeys',
      href: '/support-groups',
      icon: (
        <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
        </svg>
      ),
      bgColor: 'bg-purple-50 hover:bg-purple-100',
      textColor: 'text-purple-600'
    }
  ];

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Welcome Back!</h1>
          <p className="mt-2 text-lg text-gray-600">
            Here's what's happening with your health journey today.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          {quickActions.map((action) => (
            <Link
              key={action.name}
              href={action.href}
              className={`${action.bgColor} rounded-lg p-6 transition-colors cursor-pointer`}
            >
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  {action.icon}
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900">{action.name}</h3>
                  <p className="mt-1 text-sm text-gray-600">{action.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Dashboard Content */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Left Column - Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Upcoming Appointments */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-gray-900">Upcoming Appointments</h2>
                  <Link href="/appointments" className="text-blue-600 hover:text-blue-500 text-sm font-medium">
                    View All
                  </Link>
                </div>
                
                {stats.upcomingAppointments.length === 0 ? (
                  <div className="text-center py-6">
                    <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a4 4 0 018 0v4m-4 8V9m0 9a4 4 0 008 0v-9m0 4V9a4 4 0 00-8 0v4m0 0V5a2 2 0 012-2h4a2 2 0 012 2v4" />
                    </svg>
                    <p className="text-gray-600 mb-4">No upcoming appointments</p>
                    <Link href="/appointments" className="btn-primary">
                      Schedule Appointment
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {stats.upcomingAppointments.map((appointment) => (
                      <div key={appointment.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold text-gray-900">
                              {appointment.specialist?.name || 'Specialist'}
                            </h3>
                            <p className="text-sm text-gray-600">
                              {appointment.specialist?.specialty || appointment.appointment_type}
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                              {new Date(appointment.appointment_date).toLocaleDateString()} at{' '}
                              {new Date(appointment.appointment_date).toLocaleTimeString([], { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </p>
                          </div>
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            appointment.status === 'confirmed' 
                              ? 'bg-green-100 text-green-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {appointment.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Screenings */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-gray-900">Recent Screenings</h2>
                  <Link href="/screening" className="text-blue-600 hover:text-blue-500 text-sm font-medium">
                    View History
                  </Link>
                </div>
                
                {stats.recentScreenings.length === 0 ? (
                  <div className="text-center py-6">
                    <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-gray-600 mb-4">No screening results yet</p>
                    <Link href="/screening" className="btn-primary">
                      Take Your First Screening
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {stats.recentScreenings.map((screening) => (
                      <div key={screening.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold text-gray-900">
                              {screening.test_type === 'questionnaire' ? 'Health Assessment' : 'Lab Results'}
                            </h3>
                            <p className="text-sm text-gray-500">
                              {new Date(screening.created_at).toLocaleDateString()}
                            </p>
                            {screening.risk_score && (
                              <p className="text-sm text-gray-600 mt-1">
                                Risk Score: {screening.risk_score.toFixed(1)}%
                              </p>
                            )}
                          </div>
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            screening.risk_level === 'low' 
                              ? 'bg-green-100 text-green-800'
                              : screening.risk_level === 'medium'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {screening.risk_level} risk
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Sidebar */}
            <div className="space-y-8">
              {/* Personalized Resources */}
              <div className="card">
                <h2 className="text-xl font-bold text-gray-900 mb-4">For You</h2>
                
                {stats.personalizedArticles.length === 0 ? (
                  <div className="text-center py-6">
                    <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    <p className="text-gray-600 mb-4">Complete your profile to get personalized content</p>
                    <Link href="/profile" className="btn-secondary">
                      Update Profile
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {stats.personalizedArticles.map((article) => (
                      <div key={article.id} className="border-b border-gray-200 pb-4 last:border-b-0 last:pb-0">
                        <h3 className="font-medium text-gray-900 text-sm leading-5 mb-2">
                          {article.title}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {article.category} • {new Date(article.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                    <Link href="/resources" className="text-blue-600 hover:text-blue-500 text-sm font-medium">
                      View All Resources →
                    </Link>
                  </div>
                )}
              </div>

              {/* Quick Stats */}
              <div className="card">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Health Overview</h2>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Screenings</span>
                    <span className="font-semibold text-gray-900">{stats.recentScreenings.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Upcoming Appointments</span>
                    <span className="font-semibold text-gray-900">{stats.upcomingAppointments.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Support Groups</span>
                    <span className="font-semibold text-gray-900">0</span>
                  </div>
                </div>
              </div>

              {/* Emergency Resources */}
              <div className="card bg-red-50 border-red-200">
                <div className="flex items-center mb-3">
                  <svg className="w-5 h-5 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <h3 className="font-semibold text-red-800">Emergency</h3>
                </div>
                <p className="text-sm text-red-700 mb-4">
                  Need immediate medical attention or have urgent questions?
                </p>
                <div className="space-y-2">
                  <Link href="/emergency" className="block w-full btn-primary bg-red-600 hover:bg-red-700 text-center">
                    Emergency Chat
                  </Link>
                  <p className="text-xs text-red-600 text-center">
                    Or call 911 for life-threatening emergencies
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default withAuth(DashboardPage);