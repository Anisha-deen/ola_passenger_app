<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

$ride_id = $_POST['ride_id'] ?? $_GET['ride_id'] ?? null;
$user_name = $_POST['user_name'] ?? $_GET['user_name'] ?? 'User';

header('Content-Type: application/json');

if (!$ride_id) {
    echo json_encode(['success' => false, 'message' => 'Ride ID is required']);
    exit;
}

$ride_id = (int)$ride_id;

// 1. Fetch Current Status and Driver ID
$status_sql = "SELECT status, driver_id FROM rides WHERE id = ?";
$status_stmt = $conn->prepare($status_sql);
$status_stmt->bind_param("i", $ride_id);
$status_stmt->execute();
$result = $status_stmt->get_result();
$ride = $result->fetch_assoc();

if (!$ride) {
    echo json_encode(['success' => false, 'message' => 'Ride not found']);
    exit;
}

$current_status = $ride['status'];
$driver_id = $ride['driver_id'];

// 2. Check if Ride is Already Started or Completed
if (in_array($current_status, ['in_progress', 'completed'])) {
    echo json_encode(['success' => false, 'message' => 'Cannot cancel ride as it is already ' . $current_status]);
    exit;
}

if ($current_status === 'cancelled') {
    echo json_encode(['success' => true, 'message' => 'Ride already cancelled']);
    exit;
}

// 3. ✅ Update DB to cancelled
$sql = "UPDATE rides SET status = 'cancelled' WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $ride_id);

if ($stmt->execute()) {
    // 🔥 RESET DRIVER STATUS to 'online' if they were assigned
    if ($driver_id) {
        $reset_sql = "UPDATE drivers SET status = 'online' WHERE id = ?";
        $reset_stmt = $conn->prepare($reset_sql);
        $reset_stmt->bind_param("i", $driver_id);
        $reset_stmt->execute();
    }

    // 🔥 CALL NODE SERVER with targeted driver info
    $url = "http://localhost:3000/cancel-ride?ride_id=$ride_id&user_name=" . urlencode($user_name);
    if ($driver_id) {
        $url .= "&driver_id=" . $driver_id;
    } else {
        error_log("[CANCEL_RIDE] No driver_id found for ride_id: $ride_id. Status was: $current_status");
    }
    
    // Use timeout to prevent hanging the API request
    $ctx = stream_context_create(['http' => ['timeout' => 2]]);
    @file_get_contents($url, false, $ctx);

    echo json_encode(['success' => true, 'message' => 'Ride cancelled successfully']);
    exit;

} else {
    echo json_encode(['success' => false, 'message' => 'Failed to cancel ride: ' . $conn->error]);
    exit;
}
?>