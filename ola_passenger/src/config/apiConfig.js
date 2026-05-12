// Configuration for the backend API URL.
// IMPORTANT: Use your machine's local IP address (e.g., 192.168.1.XXX)
// if you are testing on a physical device or Android emulator.
// Avoid using 'localhost' as it points to the device/emulator itself.

export const API_CONFIG = {
  // Update this with your local PC IP address
  BASE_URL: 'http://192.168.0.7/passenger/backend/api',
  SOCKET_URL: 'http://192.168.0.7:3000',
  TIMEOUT: 10000,
};

export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login.php',
    SEND_OTP: '/auth/send_otp.php',
    VERIFY_OTP: '/auth/verify_otp.php',
    UPDATE_PROFILE: '/user/update_profile.php',
  },
  DRIVERS: {
    AVAILABLE: '/drivers/available_drivers.php',
  },
  RIDES: {
    REQUEST: '/rides/request_ride.php',
    STATUS: '/rides/get_status.php',
    CANCEL: '/rides/cancel_ride.php',
    HISTORY: '/rides/history.php',
    ESTIMATES: '/rides/get_estimates.php',
    VERIFY_OTP: '/rides/verify_otp.php',
    UPDATE_STATUS: '/rides/update_status.php',
  },
  PAYMENTS: {
    PROCESS: '/payments/process_payment.php',
    UPDATE_STATUS: '/payments/update_payment_status.php',
  },
  RATINGS: {
    SUBMIT: '/ratings/submit_rating.php',
  },
};
