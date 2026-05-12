<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

// Accept GET or POST data
$input = $_REQUEST;

$vehicle_type = isset($input['vehicle_type']) ? sanitize($conn, $input['vehicle_type']) : null;

// Build query
$sql = "SELECT id, name, vehicle_type, vehicle_number, current_lat, current_lng FROM drivers WHERE status = 'online'";

if ($vehicle_type) {
    $sql .= " AND vehicle_type = '$vehicle_type'";
}

$result = $conn->query($sql);

if ($result) {
    $drivers = [];
    while ($row = $result->fetch_assoc()) {
        $drivers[] = $row;
    }
    sendResponse('success', 'Drivers fetched successfully', $drivers);
} else {
    sendResponse('error', 'Failed to fetch drivers: ' . $conn->error);
}
?>
