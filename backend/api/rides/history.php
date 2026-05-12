<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

// Accept GET or POST data
$input = $_REQUEST;

if (!isset($input['user_id'])) {
    sendResponse('error', 'User ID is required');
}

$user_id = (int)$input['user_id'];

// Get ride history for the user
$sql = "SELECT r.*, d.name as driver_name, d.vehicle_number 
        FROM rides r 
        LEFT JOIN drivers d ON r.driver_id = d.id 
        WHERE r.user_id = ? 
        ORDER BY r.created_at DESC";

$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result) {
    $rides = [];
    while ($row = $result->fetch_assoc()) {
        $rides[] = $row;
    }
    sendResponse('success', 'Ride history fetched successfully', $rides);
} else {
    sendResponse('error', 'Failed to fetch ride history: ' . $conn->error);
}
?>
