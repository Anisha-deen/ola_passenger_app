<?php
/**
 * Simple script to test the backend functionality.
 * Run this from your browser: http://localhost/ola_passenger_app/backend/test_api.php
 */

require_once 'config/db.php';
require_once 'includes/helpers.php';

header('Content-Type: text/html');
echo "<h1>Ola Passenger App Backend - API Test Tool</h1>";

function testEndpoint($name, $url, $method = 'GET', $data = null) {
    echo "<h3>Testing: $name</h3>";
    echo "<b>URL:</b> $url<br>";
    echo "<b>Method:</b> $method<br>";
    
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    
    if ($method == 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
        curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type: application/json'));
    }
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    
    echo "<b>Response Code:</b> $httpCode<br>";
    echo "<b>Response:</b> <pre>" . json_encode(json_decode($response), JSON_PRETTY_PRINT) . "</pre>";
    echo "<hr>";
}

// Get the base URL
$host = $_SERVER['HTTP_HOST'];
$uri = rtrim(dirname($_SERVER['PHP_SELF']), '/\\');
$baseUrl = "http://$host$uri/api";

// 1. Test Login
testEndpoint("Login / Registration", "$baseUrl/auth/login.php", "POST", [
    "phone" => "9988776655",
    "name" => "Test User"
]);

// 2. Test Available Drivers
testEndpoint("Get Available Drivers", "$baseUrl/drivers/available_drivers.php?vehicle_type=Mini");

// 3. Test Request Ride
testEndpoint("Request Ride", "$baseUrl/rides/request_ride.php", "POST", [
    "user_id" => 1,
    "pickup_lat" => 12.9716,
    "pickup_lng" => 77.5946,
    "drop_lat" => 12.2958,
    "drop_lng" => 76.6394,
    "pickup_address" => "Bangalore",
    "drop_address" => "Mysore",
    "vehicle_type" => "Mini"
]);

// 4. Test History
testEndpoint("User History", "$baseUrl/rides/history.php?user_id=1");
?>
