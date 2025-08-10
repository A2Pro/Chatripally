import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';

class ApiService {
  constructor() {
    this.axios = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.axios.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('authToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor for error handling
    this.axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async register(userData) {
    const response = await this.axios.post('/auth/register', userData);
    return response.data;
  }

  async login(credentials) {
    const response = await this.axios.post('/auth/login', credentials);
    return response.data;
  }

  async verifyToken() {
    const response = await this.axios.get('/auth/verify-token');
    return response.data;
  }

  async changePassword(passwordData) {
    const response = await this.axios.post('/auth/change-password', passwordData);
    return response.data;
  }

  async deactivateAccount() {
    const response = await this.axios.post('/auth/deactivate');
    return response.data;
  }

  // Profile endpoints
  async getProfile() {
    const response = await this.axios.get('/profile/me');
    return response.data;
  }

  async updateProfile(profileData) {
    const response = await this.axios.put('/profile/update', profileData);
    return response.data;
  }

  async getMedicalProfile() {
    const response = await this.axios.get('/profile/medical');
    return response.data;
  }

  async saveMedicalProfile(medicalData) {
    const response = await this.axios.post('/profile/medical', medicalData);
    return response.data;
  }

  async addMedicalRecord(recordData) {
    const response = await this.axios.post('/profile/medical/records', recordData);
    return response.data;
  }

  async deleteMedicalRecord(recordId) {
    const response = await this.axios.delete(`/profile/medical/records/${recordId}`);
    return response.data;
  }

  // Screening endpoints
  async getScreeningQuestions() {
    const response = await this.axios.get('/screening/questions');
    return response.data;
  }

  async submitScreening(answers) {
    const response = await this.axios.post('/screening/submit', { answers });
    return response.data;
  }

  async getScreeningHistory() {
    const response = await this.axios.get('/screening/history');
    return response.data;
  }

  async getScreeningResult(testId) {
    const response = await this.axios.get(`/screening/${testId}`);
    return response.data;
  }

  async uploadLabResults(files) {
    const response = await this.axios.post('/screening/upload', { files });
    return response.data;
  }

  // Specialists endpoints
  async searchSpecialists(searchData) {
    const response = await this.axios.post('/specialists/search', searchData);
    return response.data;
  }

  async getSpecialistDetails(specialistId) {
    const response = await this.axios.get(`/specialists/${specialistId}`);
    return response.data;
  }

  async sendUrgentAlert(alertData) {
    const response = await this.axios.post('/specialists/urgent-alert', alertData);
    return response.data;
  }

  async detectLocation() {
    const response = await this.axios.post('/specialists/detect-location');
    return response.data;
  }

  // Appointments endpoints
  async bookAppointment(appointmentData) {
    const response = await this.axios.post('/appointments/book', appointmentData);
    return response.data;
  }

  async getMyAppointments(params = {}) {
    const response = await this.axios.get('/appointments/my-appointments', { params });
    return response.data;
  }

  async getAppointmentDetails(appointmentId) {
    const response = await this.axios.get(`/appointments/${appointmentId}`);
    return response.data;
  }

  async updateAppointment(appointmentId, updateData) {
    const response = await this.axios.put(`/appointments/${appointmentId}/update`, updateData);
    return response.data;
  }

  async cancelAppointment(appointmentId, reason) {
    const response = await this.axios.post(`/appointments/${appointmentId}/cancel`, { reason });
    return response.data;
  }

  async rescheduleAppointment(appointmentId, newDate) {
    const response = await this.axios.post(`/appointments/${appointmentId}/reschedule`, { new_date: newDate });
    return response.data;
  }

  async getAvailableSlots(specialistId, params = {}) {
    const response = await this.axios.get(`/appointments/available-slots/${specialistId}`, { params });
    return response.data;
  }

  async getUpcomingAppointments() {
    const response = await this.axios.get('/appointments/upcoming');
    return response.data;
  }

  // Resources endpoints
  async getArticles(params = {}) {
    const response = await this.axios.get('/resources/articles', { params });
    return response.data;
  }

  async getPersonalizedArticles() {
    const response = await this.axios.get('/resources/articles/personalized');
    return response.data;
  }

  async getArticleDetails(articleId) {
    const response = await this.axios.get(`/resources/articles/${articleId}`);
    return response.data;
  }

  async getArticleCategories() {
    const response = await this.axios.get('/resources/articles/categories');
    return response.data;
  }

  async getLifestyleTips() {
    const response = await this.axios.get('/resources/lifestyle-tips');
    return response.data;
  }

  async getEmergencyResources() {
    const response = await this.axios.get('/resources/emergency-resources');
    return response.data;
  }

  async getTreatmentCenters() {
    const response = await this.axios.get('/resources/treatment-centers');
    return response.data;
  }

  // Communication endpoints
  async sendMessage(messageData) {
    const response = await this.axios.post('/communication/messages/send', messageData);
    return response.data;
  }

  async getConversations() {
    const response = await this.axios.get('/communication/messages/conversations');
    return response.data;
  }

  async getConversationMessages(partnerId, params = {}) {
    const response = await this.axios.get(`/communication/messages/conversation/${partnerId}`, { params });
    return response.data;
  }

  async markMessageAsRead(messageId) {
    const response = await this.axios.post(`/communication/messages/${messageId}/read`);
    return response.data;
  }

  async requestVideoCall(requestData) {
    const response = await this.axios.post('/communication/video-call/request', requestData);
    return response.data;
  }

  async respondToVideoCall(responseData) {
    const response = await this.axios.post('/communication/video-call/respond', responseData);
    return response.data;
  }

  async getAvailableSpecialists() {
    const response = await this.axios.get('/communication/specialists/available');
    return response.data;
  }

  async startEmergencyChat(emergencyData) {
    const response = await this.axios.post('/communication/emergency-chat', emergencyData);
    return response.data;
  }

  // Support Groups endpoints
  async getSupportGroups(params = {}) {
    const response = await this.axios.get('/support-groups/', { params });
    return response.data;
  }

  async getMySupportGroups() {
    const response = await this.axios.get('/support-groups/my-groups');
    return response.data;
  }

  async createSupportGroup(groupData) {
    const response = await this.axios.post('/support-groups/create', groupData);
    return response.data;
  }

  async joinSupportGroup(groupId) {
    const response = await this.axios.post(`/support-groups/${groupId}/join`);
    return response.data;
  }

  async leaveSupportGroup(groupId) {
    const response = await this.axios.post(`/support-groups/${groupId}/leave`);
    return response.data;
  }

  async getGroupMessages(groupId, params = {}) {
    const response = await this.axios.get(`/support-groups/${groupId}/messages`, { params });
    return response.data;
  }

  async sendGroupMessage(groupId, messageData) {
    const response = await this.axios.post(`/support-groups/${groupId}/messages`, messageData);
    return response.data;
  }

  async getGroupMembers(groupId) {
    const response = await this.axios.get(`/support-groups/${groupId}/members`);
    return response.data;
  }

  async getGlobalRides() {
    const response = await this.axios.get('/support-groups/rides/global');
    return response.data;
  }

  async requestRide(rideData) {
    const response = await this.axios.post('/support-groups/rides/request', rideData);
    return response.data;
  }

  // Group-specific ride endpoints
  async getGroupRides(groupId) {
    const response = await this.axios.get(`/support-groups/${groupId}/rides`);
    return response.data;
  }

  async createGroupRide(groupId, rideData) {
    const response = await this.axios.post(`/support-groups/${groupId}/rides`, rideData);
    return response.data;
  }

  async joinGroupRide(groupId, rideId) {
    const response = await this.axios.post(`/support-groups/${groupId}/rides/${rideId}/join`);
    return response.data;
  }

  async leaveGroupRide(groupId, rideId) {
    const response = await this.axios.post(`/support-groups/${groupId}/rides/${rideId}/leave`);
    return response.data;
  }

  // Health check
  async healthCheck() {
    const response = await this.axios.get('/health');
    return response.data;
  }
}

const apiService = new ApiService();
export default apiService;