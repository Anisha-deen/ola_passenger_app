<?php
require_once '../../config/db.php';
require_once '../../includes/helpers.php';

/**
 * Handle Profile Update (POST or PUT)
 */

// 1. Get request method
$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'POST' && $method !== 'PUT') {
    sendResponse('error', 'Invalid request method. Only POST and PUT are accepted.');
}

// 2. Clear output buffer for JSON only
header('Content-Type: application/json');

// 3. Get input from php://input
$input = json_decode(file_get_contents('php://input'), true);
if (!$input) {
    $input = $_POST;
}

// 4. Validation: phone and name are required
$phone = isset($input['phone']) ? sanitize($conn, $input['phone']) : '';
$name = isset($input['name']) ? sanitize($conn, $input['name']) : '';

if (empty($phone) || empty($name)) {
    echo json_encode([
        "success" => false, 
        "message" => "Required fields missing: phone and name."
    ]);
    exit;
}

// 5. Update Database
$sql = "UPDATE users SET name = ? WHERE phone = ?";
$stmt = $conn->prepare($sql);

if (!$stmt) {
    echo json_encode([
        "success" => false,
        "message" => "SQL Prepare failed: " . $conn->error
    ]);
    exit;
}

$stmt->bind_param("ss", $name, $phone);

if ($stmt->execute()) {
    // We'll return success true even if 0 rows modified if no SQL error occurred
    echo json_encode([
        "success" => true,
        "message" => "Profile updated successfully.",
        "data" => [
            "name" => $name,
            "phone" => $phone
        ]
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "Database execution error.",
        "db_error" => $stmt->error
    ]);
}
?>
