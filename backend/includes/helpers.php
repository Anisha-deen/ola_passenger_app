<?php
// Function to send JSON response
function sendResponse($status, $message, $data = null) {
    header('Content-Type: application/json');
    $response = [
        "status" => $status,
        "message" => $message
    ];
    if ($data !== null) {
        $response["data"] = $data;
    }
    echo json_encode($response);
    exit;
}

// Function to sanitize input
function sanitize($conn, $data) {
    return mysqli_real_escape_string($conn, trim($data));
}

// Function to validate required fields
function validateFields($data, $fields) {
    foreach ($fields as $field) {
        if (!isset($data[$field]) || empty(trim($data[$field]))) {
            return false;
        }
    }
    return true;
}

// Function to get current user data (Mock for now, can be expanded for JWT later)
function getCurrentUser($conn, $phone) {
    $sql = "SELECT * FROM users WHERE phone = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $phone);
    $stmt->execute();
    return $stmt->get_result()->fetch_assoc();
}

// Function to get user by ID
function getUserById($conn, $userId) {
    $sql = "SELECT * FROM users WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    return $stmt->get_result()->fetch_assoc();
}

// Simple token generation (can be replaced with actual Firebase JWT if needed)
function generateToken($userId, $phone) {
    $secret = "OlaCloneSecretKey2026";
    $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
    $payload = json_encode([
        'user_id' => $userId,
        'phone' => $phone,
        'iat' => time(),
        'exp' => time() + (86400 * 30) // 30 days
    ]);

    $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
    $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($payload));
    $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, $secret, true);
    $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));

    return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
}

// Define the unified pricing schema (matching the frontend's ride options)
function getPricingSchema() {
    return [
        "mini"  => ["base" => 80,  "per_km" => 12, "per_min" => 1],
        "prime" => ["base" => 140, "per_km" => 18, "per_min" => 2],
        "auto"  => ["base" => 50,  "per_km" => 8,  "per_min" => 1],
        "bike"  => ["base" => 35,  "per_km" => 5,  "per_min" => 0.5]
    ];
}

// Function to calculate route distance (km) and duration (mins) using OSRM
function calculate_osrm_route($pickup_lat, $pickup_lng, $drop_lat, $drop_lng) {
    if (empty($pickup_lat) || empty($pickup_lng) || empty($drop_lat) || empty($drop_lng)) {
        return ["distance" => 0, "duration" => 0];
    }
    
    // OSRM URL format: lon,lat;lon,lat
    $url = "https://router.project-osrm.org/route/v1/driving/{$pickup_lng},{$pickup_lat};{$drop_lng},{$drop_lat}?overview=false";
    
    // Use cURL for better handling and timeout
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
    curl_setopt($ch, CURLOPT_TIMEOUT, 3); // 3 seconds timeout
    curl_setopt($ch, CURLOPT_USERAGENT, "OlaCloneBackend/1.0"); // OSRM requires User-Agent
    $response = curl_exec($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    // curl_close is deprecated in PHP 8.5+, the garbage collector handles it when $ch goes out of scope.
    
    if ($http_code === 200 && $response) {
        $data = json_decode($response, true);
        if (isset($data['routes'][0])) {
            $distance_km = $data['routes'][0]['distance'] / 1000;
            $duration_min = $data['routes'][0]['duration'] / 60;
            return [
                "distance" => round($distance_km, 2),
                "duration" => round($duration_min, 1)
            ];
        }
    }
    
    // Fallback: Haversine distance with basic time heuristic if OSRM fails
    $distance_km = calculateHaversineDistance($pickup_lat, $pickup_lng, $drop_lat, $drop_lng);
    return [
        "distance" => round($distance_km, 2),
        "duration" => round($distance_km * 2, 1) // rough heuristic: 2 mins per km
    ];
}

// Function to calculate exact fare
function calculate_fare($vehicle_type, $distance_km, $duration_min) {
    $pricing = getPricingSchema();
    // Default to 'mini' if type not found to avoid errors
    $type = strtolower($vehicle_type);
    if (!isset($pricing[$type])) {
        $type = 'mini';
    }
    
    $p = $pricing[$type];
    $fare = $p['base'] + ($distance_km * $p['per_km']) + ($duration_min * $p['per_min']);
    
    // Applying minimal logical fare bound
    if ($fare < 35 && $type == 'bike') {
        $fare = 35;
    } else if ($fare < 50 && $type != 'bike') {
        $fare = 50; 
    }
    
    return ceil($fare);
}

// Helper for Haversine distance (fallback)
function calculateHaversineDistance($lat1, $lon1, $lat2, $lon2) {
    $R = 6371; // Earth radius in km
    $dLat = deg2rad($lat2 - $lat1);
    $dLon = deg2rad($lon2 - $lon1);

    $a = sin($dLat/2) * sin($dLat/2) +
         cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
         sin($dLon/2) * sin($dLon/2);

    $c = 2 * atan2(sqrt($a), sqrt(1-$a));
    return $R * $c;
}
?>
