<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

// Accept POST data
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    $input = $_POST;
}

if (!validateFields($input, ['phone', 'otp'])) {
    sendResponse('error', 'Phone and OTP are required');
}

$phone = sanitize($conn, $input['phone']);
$inputOtp = sanitize($conn, $input['otp']);

// Get user
$user = getCurrentUser($conn, $phone);

if (!$user) {
    sendResponse('error', 'User not found');
}

// Security: Check max attempts
if ($user['otp_attempts'] >= 3) {
    sendResponse('error', 'Too many failed attempts. Please request a new OTP.');
}

// Check if OTP is correct
if ($user['otp'] !== $inputOtp) {
    // Increment attempts
    $sql = "UPDATE users SET otp_attempts = otp_attempts + 1 WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $user['id']);
    $stmt->execute();
    
    sendResponse('error', 'Invalid OTP');
}

// Check expiry
$expiry = strtotime($user['otp_expiry']);
if (time() > $expiry) {
    sendResponse('error', 'OTP expired');
}

// Success! Clear OTP and attempts
$sql = "UPDATE users SET otp = NULL, otp_expiry = NULL, otp_attempts = 0 WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $user['id']);
$stmt->execute();

// Optionally generate JWT token
$token = generateToken($user['id'], $user['phone']);

// Prepare response data
unset($user['otp']); // Hide sensitive fields
unset($user['otp_expiry']);
unset($user['otp_attempts']);

$responseData = [
    "user" => $user,
    "token" => $token
];

sendResponse('success', 'Logged in successfully', $responseData);
?>
