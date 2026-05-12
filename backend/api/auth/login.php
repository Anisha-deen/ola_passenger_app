<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

// Accept POST data
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    // If not JSON, try normal POST
    $input = $_POST;
}

if (!validateFields($input, ['phone'])) {
    sendResponse('error', 'Phone number is required');
}

$phone = sanitize($conn, $input['phone']);
$name = isset($input['name']) ? sanitize($conn, $input['name']) : 'New Rider';

// Check if user exists
$user = getCurrentUser($conn, $phone);

/**
 * Ride OTP Logic:
 * - Existing user: Return already stored ride_otp (Preserve behavior)
 * - New user: Generate and save a new 4-digit ride_otp
 */

if ($user) {
    // User already exists, return data (including ride_otp)
    sendResponse('success', 'User logged in successfully', $user);
} else {
    // New user, create user with random 4-digit ride OTP
    $rideOtp = str_pad(rand(1000, 9999), 4, '0', STR_PAD_LEFT);
    $sql = "INSERT INTO users (name, phone, ride_otp) VALUES (?, ?, ?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("sss", $name, $phone, $rideOtp);
    
    if ($stmt->execute()) {
        $userId = $conn->insert_id;
        $newUser = [
            "id" => $userId,
            "name" => $name,
            "phone" => $phone,
            "ride_otp" => $rideOtp,
            "created_at" => date('Y-m-d H:i:s')
        ];
        sendResponse('success', 'User registered and logged in successfully', $newUser);
    } else {
        sendResponse('error', 'Failed to register user: ' . $conn->error);
    }
}
?>
