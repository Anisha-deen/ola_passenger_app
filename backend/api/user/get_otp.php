<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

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

// Check if user exists
$user = getCurrentUser($conn, $phone);

if ($user) {
    // User already exists, return data (including ride_otp)
    sendResponse('success', 'User OTP fetched successfully', [
        "user_id" => $user['id'],
        "ride_otp" => $user['ride_otp']
    ]);
} else {
    // New user, create user with random 4-digit ride OTP
    $rideOtp = str_pad(rand(1000, 9999), 4, '0', STR_PAD_LEFT);
    $sql = "INSERT INTO users (name, phone, ride_otp) VALUES (?, ?, ?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("sss", $name, $phone, $rideOtp);
    
    if ($stmt->execute()) {
        $userId = $conn->insert_id;
        sendResponse('success', 'User registered and OTP generated', [
            "user_id" => $userId,
            "ride_otp" => $rideOtp
        ]);
    } else {
        sendResponse('error', 'Failed to register user: ' . $conn->error);
    }
}
?>