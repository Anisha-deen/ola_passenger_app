<?php
require_once '../../config/db.php';

header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");
header("Cache-Control: post-check=0, pre-check=0", false);
header("Pragma: no-cache");
header('Content-Type: application/json');

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;

$ride_id = $input['ride_id'] ?? null;
$status = $input['status'] ?? null;
$driver_id = $input['driver_id'] ?? null; // To optionally validate driver

error_log("UpdateRideStatus called - ride_id: " . print_r($ride_id, true) . ", status: " . print_r($status, true));

if (!$ride_id || !$status) {
    echo json_encode(['success' => false, 'message' => 'ride_id and status are required']);
    exit;
}

if (!in_array($status, ['ongoing', 'completed'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid status limit. Must be ongoing or completed']);
    exit;
}

// Validate ride exists and get assigned driver if we want to check
$check_sql = "SELECT id, driver_id, status FROM rides WHERE id = ?";
$stmt_check = $conn->prepare($check_sql);
$stmt_check->bind_param("i", $ride_id);
$stmt_check->execute();
$result = $stmt_check->get_result();

if ($result->num_rows === 0) {
    echo json_encode(['success' => false, 'message' => 'Invalid ride_id, ride does not exist']);
    exit;
}

$ride = $result->fetch_assoc();

if ($driver_id && $ride['driver_id'] != $driver_id) {
    echo json_encode(['success' => false, 'message' => 'Only assigned driver can update status']);
    exit;
}

// Update DB
$sql = "UPDATE rides SET status = ? WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("si", $status, $ride_id);

if ($stmt->execute()) {
    
    // Call Node Server for realtime socket events
    $node_host = "http://localhost:3000"; 
    
    $ctx = stream_context_create(['http' => ['timeout' => 2]]);
    if ($status === 'ongoing') {
        @file_get_contents("$node_host/ride-started?ride_id=$ride_id", false, $ctx);
    } else if ($status === 'completed') {
        // 🔥 RESET DRIVER STATUS to 'online'
        if ($ride['driver_id']) {
            $reset_sql = "UPDATE drivers SET status = 'online' WHERE id = ?";
            $reset_stmt = $conn->prepare($reset_sql);
            $reset_stmt->bind_param("i", $ride['driver_id']);
            $reset_stmt->execute();
        }
        @file_get_contents("$node_host/ride-completed?ride_id=$ride_id", false, $ctx);
    }
    
    
    error_log("UpdateRideStatus success for ride_id: $ride_id to $status");
    echo json_encode(['success' => true, 'status' => $status]);
} else {
    error_log("UpdateRideStatus DB error for ride_id: $ride_id - " . $conn->error);
    echo json_encode(['success' => false, 'message' => 'Failed to update ride status: ' . $conn->error]);
}
?>
