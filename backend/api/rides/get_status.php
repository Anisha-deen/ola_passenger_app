<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

// Accept GET or POST data
$input = $_REQUEST;

if (!isset($input['ride_id'])) {
    sendResponse('error', 'Ride ID is required');
}

$ride_id = (int)$input['ride_id'];

// Get ride details with driver info (if available)
$sql = "SELECT r.*, d.name as driver_name, d.phone as driver_phone, d.vehicle_number, d.vehicle_type, d.current_lat as driver_lat, d.current_lng as driver_lng,
        (SELECT IFNULL(ROUND(AVG(rt.rating), 1), 0.0) FROM ratings rt JOIN rides rd ON rt.ride_id = rd.id WHERE rd.driver_id = d.id AND rt.rated_by = 'passenger') as driver_rating
        FROM rides r 
        LEFT JOIN drivers d ON r.driver_id = d.id 
        WHERE r.id = ?";

$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $ride_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $ride = $result->fetch_assoc();
    sendResponse('success', 'Ride status fetched successfully', $ride);
} else {
    sendResponse('error', 'Ride not found');
}
?>
