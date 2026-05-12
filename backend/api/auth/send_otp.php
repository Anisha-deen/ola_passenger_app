<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';
require_once '../../services/sms_service.php';

// Accept POST data
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    $input = $_POST;
}

if (!validateFields($input, ['phone'])) {
    sendResponse('error', 'Phone number is required');
}

$phone = sanitize($conn, $input['phone']);
$name = isset($input['name']) ? sanitize($conn, $input['name']) : 'New Rider';

// Generate 6-digit OTP
$otp = str_pad(rand(0, 999999), 6, '0', STR_PAD_LEFT);
$expiry = date('Y-m-d H:i:s', strtotime('+5 minutes'));

// Check if user exists
$user = getCurrentUser($conn, $phone);

if ($user) {
    // Update existing user
    $sql = "UPDATE users SET otp = ?, otp_expiry = ?, otp_attempts = 0 WHERE phone = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("sss", $otp, $expiry, $phone);
} else {
    // Create new user with a unique, random 4-digit ride_otp
    $rideOtp = str_pad(rand(0, 9999), 4, '0', STR_PAD_LEFT);
    $sql = "INSERT INTO users (name, phone, otp, otp_expiry, otp_attempts, ride_otp) VALUES (?, ?, ?, ?, 0, ?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("sssss", $name, $phone, $otp, $expiry, $rideOtp);
}

if ($stmt->execute()) {
    // Send OTP via SMS Service
    $smsService = new SMSService();
    $smsSent = $smsService->sendOTP($phone, $otp);
    
    if ($smsSent) {
        // DO NOT return OTP in response in production
        // For development/debugging, we might log it or return it conditionally.
        $responseData = [];
        if (defined('DEBUG_MODE') && DEBUG_MODE) {
            $responseData['otp_debug'] = $otp; // ONLY for internal testing
        }
        
        sendResponse('success', 'OTP sent successfully to ' . $phone, $responseData);
    } else {
        sendResponse('error', 'Failed to send SMS. Please try again later.');
    }
} else {
    sendResponse('error', 'Database error: ' . $conn->error);
}
?>
