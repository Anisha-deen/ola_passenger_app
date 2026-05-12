<?php
require_once '../../config/db.php';

header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");
header("Cache-Control: post-check=0, pre-check=0", false);
header("Pragma: no-cache");
header('Content-Type: application/json');

$ride_id = $_GET['ride_id'] ?? $_POST['ride_id'] ?? null;

error_log("GetRideStatus called - ride_id: " . print_r($ride_id, true));

if (!$ride_id) {
    echo json_encode(['success' => false, 'message' => 'ride_id is required']);
    exit;
}

$sql = "SELECT status, payment_status, fare, distance, eta_minutes FROM rides WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $ride_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $row = $result->fetch_assoc();
    error_log("GetRideStatus success for ride_id: $ride_id - Status: " . $row['status'] . ", Payment: " . $row['payment_status']);
    echo json_encode([
        'success' => true, 
        'status' => $row['status'],
        'payment_status' => $row['payment_status'] ?? 'pending',
        'fare' => (float)$row['fare'],
        'distance' => (float)$row['distance'],
        'eta_minutes' => (int)$row['eta_minutes']
    ]);
} else {
    error_log("GetRideStatus error - Invalid ride_id: $ride_id");
    echo json_encode(['success' => false, 'message' => 'Invalid ride_id, ride does not exist']);
}
?>
