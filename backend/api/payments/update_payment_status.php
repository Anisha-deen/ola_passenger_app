<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

require_once __DIR__ . '/../../config/db.php';

// ── Read input ────────────────────────────────────────────────────────────────
$data = json_decode(file_get_contents("php://input"));

$ride_id = $conn->real_escape_string($data->ride_id);
$payment_method = isset($data->payment_method) ? $conn->real_escape_string($data->payment_method) : 'cash';

// ── Fetch ride details to ensure consistency ──────────────────────────────────
$check_sql = "SELECT id, fare, user_id FROM rides WHERE id = '$ride_id'";
$result = $conn->query($check_sql);

if ($result->num_rows === 0) {
    http_response_code(404);
    echo json_encode(["success" => false, "message" => "Ride not found"]);
    exit;
}

$ride = $result->fetch_assoc();
$amount = $ride['fare'];

// ── Sync with payments table ──────────────────────────────────────────────────
// Check if a payment record already exists
$payment_check_sql = "SELECT id FROM payments WHERE ride_id = '$ride_id'";
$payment_result = $conn->query($payment_check_sql);

if ($payment_result->num_rows === 0) {
    // Create new payment record
    $txn_id = 'TXN_' . time() . '_' . $ride_id;
    $insert_payment_sql = "INSERT INTO payments (ride_id, amount, payment_method, status, transaction_id) 
                           VALUES ('$ride_id', '$amount', '$payment_method', 'completed', '$txn_id')";
    $conn->query($insert_payment_sql);
} else {
    // Update existing record to 'completed'
    $update_payment_sql = "UPDATE payments SET status = 'completed' WHERE ride_id = '$ride_id'";
    $conn->query($update_payment_sql);
}

// ── Update payment_status in rides table ──────────────────────────────────────
$sql = "UPDATE rides SET payment_status = 'paid' WHERE id = '$ride_id'";

if ($conn->query($sql) === TRUE) {

    // ── Notify driver via Socket.IO ───────────────────────────────────────────
    $node_host = "http://localhost:3000";
    $socket_url = "$node_host/payment-completed?ride_id=$ride_id";
    
    $ctx = stream_context_create(['http' => ['timeout' => 2]]);
    $notify_res = @file_get_contents($socket_url, false, $ctx);
    
    if ($notify_res === FALSE) {
        error_log("Failed to notify socket server at $socket_url");
    }

    http_response_code(200);
    echo json_encode(["success" => true]);
} else {
    http_response_code(503);
    echo json_encode([
        "success" => false,
        "message" => "DB error: " . $conn->error
    ]);
}

$conn->close();
?>
