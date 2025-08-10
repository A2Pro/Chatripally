'use client';

import { useState, useEffect } from 'react';
import { withAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import apiService from '@/services/api';
import toast from 'react-hot-toast';

function ResourcesPage() {
  const [activeTab, setActiveTab] = useState('articles');
  const [articles, setArticles] = useState([]);
  const [personalizedArticles, setPersonalizedArticles] = useState([]);
  const [lifestyleTips, setLifestyleTips] = useState(null);
  const [emergencyResources, setEmergencyResources] = useState(null);
  const [treatmentCenters, setTreatmentCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');

  useEffect(() => {
    loadResourcesData();
  }, []);

  useEffect(() => {
    if (activeTab === 'articles') {
      loadArticles();
    }
  }, [selectedCategory, activeTab]);

  const loadResourcesData = async () => {
    try {
      setLoading(true);
      const [personalizedRes, lifestyleRes, emergencyRes, treatmentRes, categoriesRes] = await Promise.all([
        apiService.getPersonalizedArticles().catch(() => ({ personalized_articles: [] })),
        apiService.getLifestyleTips().catch(() => null),
        apiService.getEmergencyResources().catch(() => null),
        apiService.getTreatmentCenters().catch(() => ({ treatment_centers: [] })),
        apiService.getArticleCategories().catch(() => ({ categories: [] }))
      ]);

      setPersonalizedArticles(personalizedRes.personalized_articles || []);
      setLifestyleTips(lifestyleRes);
      setEmergencyResources(emergencyRes);
      setTreatmentCenters(treatmentRes.treatment_centers || []);
      setCategories(categoriesRes.categories || []);
    } catch (error) {
      console.error('Error loading resources:', error);
      toast.error('Failed to load some resources');
    } finally {
      setLoading(false);
    }
  };

  const loadArticles = async () => {
    try {
      const params = selectedCategory ? { category: selectedCategory } : {};
      const response = await apiService.getArticles(params);
      setArticles(response.articles || []);
    } catch (error) {
      console.error('Error loading articles:', error);
      toast.error('Failed to load articles');
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'general': return '📰';
      case 'diet': return '🥗';
      case 'exercise': return '🏃‍♀️';
      case 'mental_health': return '🧠';
      case 'treatment': return '💊';
      default: return '📄';
    }
  };

  const getTipIcon = (category) => {
    switch (category) {
      case 'diet': return '🍎';
      case 'exercise': return '💪';
      case 'mental_health': return '🧘‍♀️';
      case 'specific': return '🎯';
      default: return '💡';
    }
  };

  const tabs = [
    { id: 'personalized', name: 'For You', icon: '⭐' },
    { id: 'articles', name: 'Articles', icon: '📚' },
    { id: 'lifestyle', name: 'Lifestyle Tips', icon: '💡' },
    { id: 'emergency', name: 'Emergency', icon: '🚨' },
    { id: 'centers', name: 'Treatment Centers', icon: '🏥' }
  ];

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Resources & Education</h1>
          <p className="mt-2 text-gray-600">
            Access personalized health information, lifestyle guidance, and emergency resources
          </p>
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
              <p className="text-gray-600">Loading resources...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Personalized Tab */}
            {activeTab === 'personalized' && (
              <div className="space-y-8">
                <div className="card">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Personalized for You</h2>
                  
                  {personalizedArticles.length === 0 ? (
                    <div className="text-center py-12">
                      <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Complete Your Profile</h3>
                      <p className="text-gray-600 mb-6">
                        Update your medical profile to receive personalized content recommendations
                      </p>
                      <button 
                        onClick={() => window.location.href = '/profile'}
                        className="btn-primary"
                      >
                        Update Profile
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {personalizedArticles.map((article) => (
                        <div key={article.id} className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                          {article.featured_image && (
                            <img 
                              src={article.featured_image} 
                              alt={article.title}
                              className="w-full h-48 object-cover"
                            />
                          )}
                          <div className="p-6">
                            <div className="flex items-center mb-2">
                              <span className="text-lg mr-2">{getCategoryIcon(article.category)}</span>
                              <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded-full">
                                {article.category.replace('_', ' ')}
                              </span>
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                              {article.title}
                            </h3>
                            <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                              {article.content?.substring(0, 150)}...
                            </p>
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-gray-500">
                                {new Date(article.created_at).toLocaleDateString()}
                              </span>
                              <button className="btn-primary text-sm px-4 py-2">
                                Read More
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Articles Tab */}
            {activeTab === 'articles' && (
              <div className="space-y-6">
                {/* Category Filter */}
                <div className="flex flex-wrap gap-2 mb-6">
                  <button
                    onClick={() => setSelectedCategory('')}
                    className={`px-4 py-2 rounded-full text-sm font-medium ${
                      selectedCategory === '' 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    All Categories
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-4 py-2 rounded-full text-sm font-medium flex items-center ${
                        selectedCategory === category 
                          ? 'bg-blue-600 text-white' 
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <span className="mr-1">{getCategoryIcon(category)}</span>
                      {category.replace('_', ' ')}
                    </button>
                  ))}
                </div>

                {/* Articles Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {articles.map((article) => (
                    <div key={article.id} className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                      {article.featured_image && (
                        <img 
                          src={article.featured_image} 
                          alt={article.title}
                          className="w-full h-48 object-cover"
                        />
                      )}
                      <div className="p-6">
                        <div className="flex items-center mb-2">
                          <span className="text-lg mr-2">{getCategoryIcon(article.category)}</span>
                          <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded-full">
                            {article.category.replace('_', ' ')}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {article.title}
                        </h3>
                        <p className="text-gray-600 text-sm mb-4">
                          {article.content?.substring(0, 150)}...
                        </p>
                        <div className="flex items-center justify-between">
                          <div className="text-xs text-gray-500">
                            {article.author && <span>By {article.author} • </span>}
                            {new Date(article.created_at).toLocaleDateString()}
                          </div>
                          <button className="btn-primary text-sm px-4 py-2">
                            Read More
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Lifestyle Tips Tab */}
            {activeTab === 'lifestyle' && lifestyleTips && (
              <div className="space-y-8">
                {/* General Tips */}
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">General Wellness Tips</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {lifestyleTips.general_tips?.map((tip, index) => (
                      <div key={index} className="card">
                        <div className="flex items-center mb-4">
                          <span className="text-2xl mr-3">{getTipIcon(tip.category)}</span>
                          <h3 className="text-lg font-semibold text-gray-900">{tip.title}</h3>
                        </div>
                        <p className="text-gray-600 mb-4">{tip.description}</p>
                        <ul className="space-y-2">
                          {tip.tips?.map((tipItem, tipIndex) => (
                            <li key={tipIndex} className="flex items-start">
                              <svg className="w-4 h-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                              <span className="text-sm text-gray-700">{tipItem}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Personalized Tips */}
                {lifestyleTips.personalized_tips?.length > 0 && (
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Personalized for Your Condition</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {lifestyleTips.personalized_tips.map((tip, index) => (
                        <div key={index} className="card bg-blue-50 border-blue-200">
                          <div className="flex items-center mb-4">
                            <span className="text-2xl mr-3">{getTipIcon(tip.category)}</span>
                            <h3 className="text-lg font-semibold text-gray-900">{tip.title}</h3>
                          </div>
                          <p className="text-gray-600 mb-4">{tip.description}</p>
                          <ul className="space-y-2">
                            {tip.tips?.map((tipItem, tipIndex) => (
                              <li key={tipIndex} className="flex items-start">
                                <svg className="w-4 h-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                <span className="text-sm text-gray-700">{tipItem}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Emergency Tab */}
            {activeTab === 'emergency' && emergencyResources && (
              <div className="space-y-8">
                {/* Emergency Hotlines */}
                <div className="card bg-red-50 border-red-200">
                  <h2 className="text-2xl font-bold text-red-800 mb-6">Emergency Hotlines</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {emergencyResources.hotlines?.map((hotline, index) => (
                      <div key={index} className="bg-white border border-red-200 rounded-lg p-4">
                        <h3 className="font-semibold text-gray-900 mb-2">{hotline.name}</h3>
                        <p className="text-red-700 font-medium text-lg mb-2">{hotline.phone}</p>
                        <p className="text-gray-600 text-sm mb-2">{hotline.description}</p>
                        {hotline.website && (
                          <a 
                            href={hotline.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-500 text-sm"
                          >
                            Visit Website →
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Warning Signs */}
                <div className="card">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">When to Seek Immediate Help</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Warning Signs</h3>
                      <ul className="space-y-3">
                        {emergencyResources.warning_signs?.map((sign, index) => (
                          <li key={index} className="flex items-start">
                            <svg className="w-5 h-5 text-yellow-500 mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                            <span className="text-gray-700">{sign}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-semibold text-red-800 mb-4">Call 911 Immediately</h3>
                      <ul className="space-y-3">
                        {emergencyResources.when_to_call_911?.map((situation, index) => (
                          <li key={index} className="flex items-start">
                            <svg className="w-5 h-5 text-red-500 mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                            <span className="text-gray-700">{situation}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Emergency Chat */}
                <div className="card bg-red-600 text-white">
                  <div className="text-center">
                    <h2 className="text-2xl font-bold mb-4">Need Immediate Help?</h2>
                    <p className="text-red-100 mb-6">
                      Connect with emergency medical professionals right now
                    </p>
                    <button className="bg-white text-red-600 font-semibold px-8 py-3 rounded-lg hover:bg-red-50 transition-colors">
                      Start Emergency Chat
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Treatment Centers Tab */}
            {activeTab === 'centers' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Leading Treatment Centers</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {treatmentCenters.map((center, index) => (
                    <div key={index} className="card hover:shadow-lg transition-shadow">
                      <div className="flex items-start justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">{center.name}</h3>
                        <span className="text-2xl">🏥</span>
                      </div>
                      
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center text-gray-600">
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          </svg>
                          <span className="text-sm">{center.location}</span>
                        </div>
                        
                        <div className="flex items-center text-gray-600">
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          <span className="text-sm">{center.phone}</span>
                        </div>
                      </div>

                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-900 mb-2">Specialties:</h4>
                        <div className="flex flex-wrap gap-1">
                          {center.specialties?.map((specialty, specIndex) => (
                            <span key={specIndex} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                              {specialty}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex space-x-2">
                        <a
                          href={center.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-primary flex-1 text-center text-sm"
                        >
                          Visit Website
                        </a>
                        <button className="btn-outline flex-1 text-sm">
                          Get Directions
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

export default withAuth(ResourcesPage);