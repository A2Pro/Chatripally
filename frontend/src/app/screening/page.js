'use client';

import { useState, useEffect } from 'react';
import { withAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import apiService from '@/services/api';
import toast from 'react-hot-toast';

function ScreeningPage() {
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [screeningHistory, setScreeningHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    loadScreeningData();
  }, []);

  const loadScreeningData = async () => {
    try {
      setLoading(true);
      const [questionsData, historyData] = await Promise.all([
        apiService.getScreeningQuestions(),
        apiService.getScreeningHistory().catch(() => ({ screening_history: [] }))
      ]);
      
      setQuestions(questionsData.questions || []);
      setScreeningHistory(historyData.screening_history || []);
    } catch (error) {
      console.error('Error loading screening data:', error);
      toast.error('Failed to load screening questions');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionId, answer) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  const prevQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    }
  };

  const submitScreening = async () => {
    try {
      setSubmitting(true);
      const response = await apiService.submitScreening(answers);
      setResult(response.screening_result);
      toast.success('Screening completed successfully!');
      
      // Reload history to include the new result
      const historyData = await apiService.getScreeningHistory();
      setScreeningHistory(historyData.screening_history || []);
    } catch (error) {
      console.error('Error submitting screening:', error);
      toast.error('Failed to submit screening');
    } finally {
      setSubmitting(false);
    }
  };

  const startNewScreening = () => {
    setCurrentQuestion(0);
    setAnswers({});
    setResult(null);
  };

  const getRiskLevelColor = (level) => {
    switch (level) {
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const renderQuestion = (question) => {
    const currentAnswer = answers[question.id];

    switch (question.type) {
      case 'number':
        return (
          <input
            type="number"
            value={currentAnswer || ''}
            onChange={(e) => handleAnswer(question.id, e.target.value)}
            className="input-field max-w-xs"
            placeholder="Enter your age"
            min="0"
            max="120"
          />
        );

      case 'radio':
        return (
          <div className="space-y-3">
            {question.options.map((option, index) => (
              <label key={index} className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={option}
                  checked={currentAnswer === option}
                  onChange={(e) => handleAnswer(question.id, e.target.value)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                />
                <span className="ml-3 text-gray-700">{option}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        return (
          <div className="space-y-3">
            {question.options.map((option, index) => {
              const selectedOptions = Array.isArray(currentAnswer) ? currentAnswer : [];
              const isSelected = selectedOptions.includes(option);
              
              return (
                <label key={index} className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => {
                      const newSelectedOptions = isSelected
                        ? selectedOptions.filter(item => item !== option)
                        : [...selectedOptions, option];
                      handleAnswer(question.id, newSelectedOptions);
                    }}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="ml-3 text-gray-700">{option}</span>
                </label>
              );
            })}
          </div>
        );

      case 'textarea':
        return (
          <textarea
            value={currentAnswer || ''}
            onChange={(e) => handleAnswer(question.id, e.target.value)}
            className="input-field"
            rows={4}
            placeholder="Please describe any existing medical conditions..."
          />
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading screening questions...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (result) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="card">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Screening Complete</h1>
              <p className="text-gray-600">Here are your personalized results</p>
            </div>

            <div className="space-y-6">
              {/* Risk Score */}
              <div className="bg-gray-50 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-gray-900">Risk Assessment</h2>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getRiskLevelColor(result.risk_level)}`}>
                    {result.risk_level?.toUpperCase()} RISK
                  </span>
                </div>
                <div className="flex items-center mb-2">
                  <span className="text-3xl font-bold text-gray-900">{result.risk_score?.toFixed(1)}%</span>
                  <span className="text-gray-600 ml-2">Risk Score</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div 
                    className={`h-3 rounded-full ${
                      result.risk_level === 'low' ? 'bg-green-500' :
                      result.risk_level === 'medium' ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.min(result.risk_score || 0, 100)}%` }}
                  />
                </div>
              </div>

              {/* AI Analysis */}
              {result.ai_analysis && (
                <div className="bg-blue-50 rounded-lg p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">AI Analysis</h2>
                  <p className="text-gray-700 leading-relaxed">{result.ai_analysis}</p>
                </div>
              )}

              {/* Recommendations */}
              {result.recommendations && (
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">Recommendations</h2>
                  <ul className="space-y-3">
                    {JSON.parse(result.recommendations).map((recommendation, index) => (
                      <li key={index} className="flex items-start">
                        <svg className="w-5 h-5 text-blue-600 mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-gray-700">{recommendation}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Next Steps */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Next Steps</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    onClick={() => window.location.href = '/specialists'}
                    className="btn-primary text-center py-3"
                  >
                    Find Specialists
                  </button>
                  <button
                    onClick={() => window.location.href = '/resources'}
                    className="btn-secondary text-center py-3"
                  >
                    View Resources
                  </button>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-center space-x-4 pt-4">
                <button
                  onClick={startNewScreening}
                  className="btn-outline"
                >
                  Take Another Screening
                </button>
                <button
                  onClick={() => setShowHistory(true)}
                  className="btn-secondary"
                >
                  View History
                </button>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (showHistory) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-3xl font-bold text-gray-900">Screening History</h1>
              <button
                onClick={() => setShowHistory(false)}
                className="btn-primary"
              >
                New Screening
              </button>
            </div>

            {screeningHistory.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-gray-600 mb-4">No screening history available</p>
                <button
                  onClick={() => setShowHistory(false)}
                  className="btn-primary"
                >
                  Take Your First Screening
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {screeningHistory.map((screening) => (
                  <div key={screening.id} className="border border-gray-200 rounded-lg p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {screening.test_type === 'questionnaire' ? 'Health Assessment' : 'Lab Results'}
                        </h3>
                        <p className="text-gray-600">{new Date(screening.created_at).toLocaleDateString()}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getRiskLevelColor(screening.risk_level)}`}>
                        {screening.risk_level?.toUpperCase()} RISK
                      </span>
                    </div>
                    
                    {screening.risk_score && (
                      <div className="mb-4">
                        <div className="flex items-center mb-2">
                          <span className="text-xl font-bold text-gray-900">{screening.risk_score.toFixed(1)}%</span>
                          <span className="text-gray-600 ml-2">Risk Score</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${
                              screening.risk_level === 'low' ? 'bg-green-500' :
                              screening.risk_level === 'medium' ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${Math.min(screening.risk_score, 100)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {screening.ai_analysis && (
                      <div className="bg-gray-50 rounded-lg p-4">
                        <h4 className="font-medium text-gray-900 mb-2">AI Analysis</h4>
                        <p className="text-gray-700 text-sm">{screening.ai_analysis}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="card">
          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-4">
              <h1 className="text-3xl font-bold text-gray-900">Health Screening</h1>
              <span className="text-sm text-gray-600">
                Question {currentQuestion + 1} of {questions.length}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Current Question */}
          {questions[currentQuestion] && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                  {questions[currentQuestion].question}
                </h2>
                {renderQuestion(questions[currentQuestion])}
                {questions[currentQuestion].required && (
                  <p className="text-sm text-gray-500 mt-2">* Required</p>
                )}
              </div>

              {/* Navigation Buttons */}
              <div className="flex justify-between pt-6">
                <button
                  onClick={prevQuestion}
                  disabled={currentQuestion === 0}
                  className="btn-outline disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>

                {currentQuestion === questions.length - 1 ? (
                  <button
                    onClick={submitScreening}
                    disabled={submitting || (questions[currentQuestion].required && !answers[questions[currentQuestion].id])}
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? 'Analyzing...' : 'Complete Screening'}
                  </button>
                ) : (
                  <button
                    onClick={nextQuestion}
                    disabled={questions[currentQuestion].required && !answers[questions[currentQuestion].id]}
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Question Navigation Dots */}
          <div className="flex justify-center mt-8 space-x-2">
            {questions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestion(index)}
                className={`w-3 h-3 rounded-full transition-colors ${
                  index === currentQuestion 
                    ? 'bg-blue-600' 
                    : answers[questions[index]?.id]
                    ? 'bg-green-500'
                    : 'bg-gray-300'
                }`}
              />
            ))}
          </div>

          {/* History Link */}
          <div className="text-center mt-6">
            <button
              onClick={() => setShowHistory(true)}
              className="text-blue-600 hover:text-blue-500 text-sm font-medium"
            >
              View Previous Screenings
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default withAuth(ScreeningPage);