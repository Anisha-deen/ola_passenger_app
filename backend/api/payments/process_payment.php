<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once __DIR__ . '/../../config/db.php';

// Get posted data
$data = json_decode(file_get_contents("php://input"));

if (
    !empty($data->ride_id) &&
    !empty($data->amount) &&
    !empty($data->payment_method)
) {
    // Sanitize and prepare data
    $ride_id = $conn->real_escape_string($data->ride_id);
    $amount = $conn->real_escape_string($data->amount);
    $payment_method = $conn->real_escape_string($data->payment_method);
    $transaction_id = isset($data->transaction_id) ? $conn->real_escape_string($data->transaction_id) : 'TXN_' . time();
    $status = 'completed'; // For demo purposes, we mark it as completed

    $sql = "INSERT INTO payments (ride_id, amount, payment_method, status, transaction_id) 
            VALUES ('$ride_id', '$amount', '$payment_method', '$status', '$transaction_id')";

    if ($conn->query($sql) === TRUE) {
        // Optionally update ride status if it's not already completed
        $updateRideSql = "UPDATE rides SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = '$ride_id'";
        $conn->query($updateRideSql);

        http_response_code(201);
        echo json_encode(array(
            "status" => "success",
            "message" => "Payment processed successfully.",
            "transaction_id" => $transaction_id
        ));
    } else {
        http_response_code(503);
        echo json_encode(array(
            "status" => "error",
            "message" => "Unable to process payment. " . $conn->error
        ));
    }
} else {
    http_response_code(400);
    echo json_encode(array(
        "status" => "error",
        "message" => "Incomplete data. ride_id, amount, and payment_method are required."
    ));
}

$conn->close();
?>
