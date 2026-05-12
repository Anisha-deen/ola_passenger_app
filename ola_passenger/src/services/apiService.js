import axios from 'axios';
import { API_CONFIG, ENDPOINTS } from '../config/apiConfig';

// Initialize Axios Instance
const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Response Interceptor for centralized error management
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // Handle globally (e.g., logging or showing generic alerts)
    console.warn('API Error:', error.response?.data || error.message);
    return Promise.reject(error.response?.data || error.message);
  }
);

/**
 * Ride-Booking API Service
 */
export const ApiService = {
  // Authentication
  login: async (phone, name = 'New Rider') => {
    return apiClient.post(ENDPOINTS.AUTH.LOGIN, { phone, name });
  },

  sendOtp: async (phone) => {
    return apiClient.post(ENDPOINTS.AUTH.SEND_OTP, { phone });
  },

  verifyLoginOtp: async (phone, otp) => {
    return apiClient.post(ENDPOINTS.AUTH.VERIFY_OTP, { phone, otp });
  },

  // Driver Discovery
  updateProfile: (userData) => {
    return apiClient.post(ENDPOINTS.AUTH.UPDATE_PROFILE, userData);
  },

  getAvailableDrivers: async (vehicleType = null) => {
    const params = vehicleType ? { vehicle_type: vehicleType } : {};
    return apiClient.get(ENDPOINTS.DRIVERS.AVAILABLE, { params });
  },

  // Ride Management
  requestRide: async (rideData) => {
    return apiClient.post(ENDPOINTS.RIDES.REQUEST, rideData);
  },

  getRideStatus: async (rideId) => {
    return apiClient.get(`${ENDPOINTS.RIDES.STATUS}?ride_id=${rideId}`);
  },

  cancelRide: async (rideId, userName = '') => {
    return apiClient.get(`${ENDPOINTS.RIDES.CANCEL}?ride_id=${rideId}&user_name=${encodeURIComponent(userName)}`);
  },

  getEstimates: async (data) => {
    return apiClient.post(ENDPOINTS.RIDES.ESTIMATES, data);
  },

  verifyOtp: async (rideId, otp) => {
    return apiClient.post(ENDPOINTS.RIDES.VERIFY_OTP, { ride_id: rideId, otp: otp });
  },


  getRideHistory: async (userId) => {
    return apiClient.get(`${ENDPOINTS.RIDES.HISTORY}?user_id=${userId}`);
  },

  processPayment: async (paymentData) => {
    return apiClient.post(ENDPOINTS.PAYMENTS.PROCESS, paymentData);
  },

  updatePaymentStatus: async (rideId, paymentMethod = 'cash') => {
    return apiClient.post(ENDPOINTS.PAYMENTS.UPDATE_STATUS, {
      ride_id: rideId,
      payment_status: 'paid',
      payment_method: paymentMethod,
    });
  },

  submitRating: async (ratingData) => {
    return apiClient.post(ENDPOINTS.RATINGS.SUBMIT, ratingData);
  },
};

export default ApiService;
