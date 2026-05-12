<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

/**
 * Accept Ride (Called by Driver App)
 */

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['ride_id']) || !isset($input['driver_id'])) {
    sendResponse('error', 'Ride ID and Driver ID are required');
    exit;
}

$ride_id = (int)$input['ride_id'];
$driver_id = (int)$input['driver_id'];

// Atomic Update: Assign driver ONLY if the ride is still in 'requested' status
$sql = "UPDATE rides SET status = 'accepted', driver_id = ? WHERE id = ? AND status = 'requested'";
$stmt = $conn->prepare($sql);
$stmt->bind_param("ii", $driver_id, $ride_id);

if ($stmt->execute()) {
    if ($stmt->affected_rows > 0) {
        // 🔥 Success: Driver claimed the ride
        // Notify Node server of the assignment so search stops and others are notified
        $node_url = "http://localhost:3000/accept-ride?ride_id=$ride_id&driver_id=$driver_id";
        $ctx = stream_context_create(['http' => ['timeout' => 2]]);
        @file_get_contents($node_url, false, $ctx);

        sendResponse('success', 'Ride accepted successfully', [
            "ride_id" => $ride_id,
            "driver_id" => $driver_id,
            "status" => "accepted"
        ]);
    } else {
        // ❌ Failure: Already assigned to another driver or status changed
        sendResponse('error', 'Ride no longer available (already taken by another driver)');
    }
} else {
    sendResponse('error', 'Database error: ' . $conn->error);
}
?>
