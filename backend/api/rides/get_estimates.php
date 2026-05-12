<?php
include "../../config/db.php";
include "../../includes/helpers.php";

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

// Haversine function is now centralized in helpers.php as a fallback.

$input = file_get_contents("php://input");
$data = json_decode($input, true);

if (!$data) {
    echo json_encode(["status" => false, "message" => "No input provided"]);
    exit;
}

$user_id = isset($data['user_id']) ? (int)$data['user_id'] : 0;
$pickup_lat = isset($data['pickup_lat']) ? (float)$data['pickup_lat'] : 0;
$pickup_lng = isset($data['pickup_lng']) ? (float)$data['pickup_lng'] : 0;
$drop_lat = isset($data['drop_lat']) ? (float)$data['drop_lat'] : 0;
$drop_lng = isset($data['drop_lng']) ? (float)$data['drop_lng'] : 0;

if (!$pickup_lat || !$drop_lat) {
    echo json_encode(["status" => false, "message" => "Missing required coordinates"]);
    exit;
}

$routeData = calculate_osrm_route($pickup_lat, $pickup_lng, $drop_lat, $drop_lng);
$distance = $routeData['distance'];
$duration = $routeData['duration'];

$rates = getPricingSchema();

$estimates = [];
foreach ($rates as $type => $config) {
    $fare = calculate_fare($type, $distance, $duration);
    $estimates[$type] = [
        "fare" => $fare,
        "distance" => number_format($distance, 2),
        "eta_minutes" => number_format($duration, 1)
    ];
}

echo json_encode([
    "status" => true,
    "distance" => number_format($distance, 2),
    "eta_minutes" => number_format($duration, 1),
    "estimates" => $estimates
]);
?>
