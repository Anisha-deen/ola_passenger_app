<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

/**
 * Update Ride Status (Called by Driver App)
 */

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['ride_id']) || !isset($input['status'])) {
    sendResponse('error', 'Ride ID and status are required');
}

$ride_id = (int)$input['ride_id'];
$status  = sanitize($conn, $input['status']);

// Validate status
$allowed_statuses = ['requested', 'accepted', 'assigned', 'arrived', 'ongoing', 'completed', 'cancelled'];
if (!in_array($status, $allowed_statuses)) {
    sendResponse('error', 'Invalid status provided');
}

$sql = "UPDATE rides SET status = ? WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("si", $status, $ride_id);

if ($stmt->execute()) {
    sendResponse('success', "Ride status updated to '$status'", [
        "ride_id" => $ride_id,
        "status"  => $status
    ]);
} else {
    sendResponse('error', 'Failed to update ride status: ' . $conn->error);
}
?>
