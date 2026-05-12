<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

/**
 * Verify Ride OTP (Called by Driver App)
 */

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['ride_id']) || !isset($input['otp'])) {
    sendResponse('error', 'Ride ID and OTP are required');
}

$ride_id = (int)$input['ride_id'];
$otp     = sanitize($conn, $input['otp']);

$sql = "SELECT id, otp FROM rides WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $ride_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $ride = $result->fetch_assoc();
    
    if ($ride['otp'] === $otp) {
        // Success: OTP matches
        sendResponse('success', 'OTP verified successfully', [
            "ride_id" => $ride_id,
            "status"  => 'verified'
        ]);
    } else {
        sendResponse('error', 'Invalid OTP. Please check with passenger.');
    }
} else {
    sendResponse('error', 'Ride not found');
}
?>
