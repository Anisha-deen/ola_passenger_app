<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';
require_once '../../includes/cors.php';

/**
 * Handle Ride Booking (POST or PUT)
 */

// 1. Get request method
$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'POST' && $method !== 'PUT') {
    sendResponse('error', 'Invalid request method. Only POST and PUT are accepted.');
}

// 2. Clear output buffer for JSON only
header('Content-Type: application/json');

// 3. Get input from php://input
$rawInput = file_get_contents('php://input');
$input = json_decode($rawInput, true);
if (!$input) {
    $input = $_POST;
}

// Log full request payload for debugging
file_put_contents('debug_request.log', "[" . date('Y-m-d H:i:s') . "] Payload: " . $rawInput . PHP_EOL, FILE_APPEND);

// 4. Validation: check required fields
$user_id = isset($input['user_id']) ? (int)$input['user_id'] : 0;
$pickup_lat = isset($input['pickup_lat']) ? (float)$input['pickup_lat'] : 0;
$pickup_lng = isset($input['pickup_lng']) ? (float)$input['pickup_lng'] : 0;
$drop_lat = isset($input['drop_lat']) ? (float)$input['drop_lat'] : 0;
$drop_lng = isset($input['drop_lng']) ? (float)$input['drop_lng'] : 0;
$pickup_address = isset($input['pickup_address']) ? sanitize($conn, $input['pickup_address']) : '';
$drop_address = isset($input['drop_address']) ? sanitize($conn, $input['drop_address']) : '';
$vehicle_type = isset($input['vehicle_type']) ? sanitize($conn, $input['vehicle_type']) : 'Mini';

if ($user_id <= 0 || $pickup_lat == 0 || $pickup_lng == 0 || $drop_lat == 0 || $drop_lng == 0) {
    $response = [
        "status" => false, 
        "message" => "Required fields missing or invalid (user_id, lats, lngs)."
    ];
    file_put_contents('debug_response.log', "[" . date('Y-m-d H:i:s') . "] Error Response: " . json_encode($response) . PHP_EOL, FILE_APPEND);
    echo json_encode($response);
    exit;
}

// 5. Fetch persistent ride_otp from users table
$userQuery = "SELECT ride_otp FROM users WHERE id = ?";
$userStmt = $conn->prepare($userQuery);
$userStmt->bind_param("i", $user_id);
$userStmt->execute();
$userResult = $userStmt->get_result();
$userData = $userResult->fetch_assoc();

$otp = $userData['ride_otp'] ?? str_pad(rand(1000, 9999), 4, '0', STR_PAD_LEFT);

// 5.1 Real Fare and Distance Calculation via OSRM
$routeData = calculate_osrm_route($pickup_lat, $pickup_lng, $drop_lat, $drop_lng);
$distance = $routeData['distance'];
$eta_minutes = ceil($routeData['duration']);
$fare = calculate_fare($vehicle_type, $distance, $eta_minutes);

// 6. Create the ride request
$query = "INSERT INTO rides (user_id, pickup_lat, pickup_lng, drop_lat, drop_lng, pickup_address, drop_address, fare, distance, eta_minutes, vehicle_type, otp, status) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested')";

$stmt = mysqli_prepare($conn, $query);

if (!$stmt) {
    $response = [
        "status" => false,
        "message" => "SQL Prepare failed: " . $conn->error
    ];
    file_put_contents('debug_response.log', "[" . date('Y-m-d H:i:s') . "] Prepare Error: " . json_encode($response) . PHP_EOL, FILE_APPEND);
    echo json_encode($response);
    exit;
}

// Bind 12 params: i d d d d s s d d i s s
mysqli_stmt_bind_param($stmt, "iddddssddiss", 
    $user_id, 
    $pickup_lat, $pickup_lng, 
    $drop_lat, $drop_lng, 
    $pickup_address, $drop_address, 
    $fare, $distance,
    $eta_minutes,
    $vehicle_type,
    $otp
);

if (mysqli_stmt_execute($stmt)) {
    $rideId = mysqli_insert_id($conn);
    $response = [
        "status" => true,
        "message" => "Ride booked successfully",
        "data" => [
            "ride_id" => $rideId,
            "otp" => $otp,
            "fare" => $fare,
            "distance" => $distance,
            "eta_minutes" => $eta_minutes
        ]
    ];
    
    // --- STEP 1: Flush response to Passenger immediately ---
    // Clear any previous output buffers to ensure Content-Length only counts the JSON
    while (ob_get_level()) ob_end_clean();
    
    ignore_user_abort(true);
    set_time_limit(0);
    
    ob_start();
    echo json_encode($response);
    $size = ob_get_length();
    
    header("Content-Type: application/json");
    header("Content-Length: $size");
    header("Connection: close");
    
    ob_end_flush();
    flush();
    
    if (session_id()) session_write_close();
    
    // --- STEP 2: Initiate Sequential Dispatch via Socket Server ---
    
    // A. Fetch Nearest Online Drivers (FIX: USE current_lat/lng)
    $driverQuery = "SELECT id, name,
          (
            6371 * acos(
              cos(radians($pickup_lat)) * 
              cos(radians(current_lat)) * 
              cos(radians(current_lng) - radians($pickup_lng)) + 
              sin(radians($pickup_lat)) * 
              sin(radians(current_lat))
            )
          ) AS distance 
          FROM drivers 
          WHERE is_available = 1 
          AND status = 'online'
          HAVING distance < 5
          ORDER BY distance ASC 
          LIMIT 12";
          
    $driverRes = $conn->query($driverQuery);
    $drivers = [];
    $debug_drivers = [];
    if ($driverRes) {
        while ($row = $driverRes->fetch_assoc()) {
            $drivers[] = (int)$row['id'];
            $debug_drivers[] = ['id' => $row['id'], 'distance' => $row['distance']];
        }
    }
    
    // Log matching results for debugging
    file_put_contents('debug_response.log', "[" . date('Y-m-d H:i:s') . "] Passenger Loc: $pickup_lat, $pickup_lng | Drivers found: " . json_encode($debug_drivers) . PHP_EOL, FILE_APPEND);
    if (!empty($drivers)) {
        $ride_details = [
            'pickup_address' => $pickup_address,
            'drop_address' => $drop_address,
            'fare' => $fare,
            'distance' => $distance,
            'vehicle_type' => $vehicle_type
        ];

        // Notify socket server to start sequential dispatch
        $socket_url = "http://localhost:3000/request-ride";
        
        $ch = curl_init($socket_url);
        $payload = json_encode([
            'ride_id' => $rideId,
            'drivers' => $drivers,
            'ride_details' => $ride_details
        ]);
        
        curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
        curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type:application/json'));
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 2); 
        curl_setopt($ch, CURLOPT_TIMEOUT, 3);
        curl_exec($ch);
    }
    
    exit; // Done background process
} else {
    $response = [
        "status" => false,
        "message" => "Ride booking execution failed: " . mysqli_stmt_error($stmt),
        "db_error" => mysqli_stmt_error($stmt),
        "sql_error" => mysqli_error($conn)
    ];
    file_put_contents('debug_response.log', "[" . date('Y-m-d H:i:s') . "] Execute Error: " . json_encode($response) . PHP_EOL, FILE_APPEND);
    echo json_encode($response);
}
?>
