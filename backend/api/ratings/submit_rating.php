<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

require_once __DIR__ . '/../../config/db.php';

// ── Ensure ratings table exists ───────────────────────────────────────────────
$conn->query("
    CREATE TABLE IF NOT EXISTS ratings (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        ride_id     INT NOT NULL,
        rating      TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
        tags        TEXT,
        feedback    TEXT,
        rated_by    ENUM('passenger','driver') DEFAULT 'passenger',
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_ride_ratedby (ride_id, rated_by)
    )
");

// ── Read input ────────────────────────────────────────────────────────────────
$data = json_decode(file_get_contents("php://input"));

if (empty($data->ride_id) || empty($data->rating)) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "ride_id and rating are required"]);
    exit;
}

$ride_id  = (int) $data->ride_id;
$rating   = (int) $data->rating;
$tags     = isset($data->tags)     ? $conn->real_escape_string(implode(',', (array)$data->tags)) : '';
$feedback = isset($data->feedback) ? $conn->real_escape_string($data->feedback) : '';
$rated_by = isset($data->rated_by) ? $conn->real_escape_string($data->rated_by) : 'passenger';

if ($rating < 1 || $rating > 5) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Rating must be between 1 and 5"]);
    exit;
}

// ── Insert (or update if re-submitted) ───────────────────────────────────────
$sql = "INSERT INTO ratings (ride_id, rating, tags, feedback, rated_by)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            rating   = VALUES(rating),
            tags     = VALUES(tags),
            feedback = VALUES(feedback)";

$stmt = $conn->prepare($sql);
$stmt->bind_param("iisss", $ride_id, $rating, $tags, $feedback, $rated_by);

if ($stmt->execute()) {
    http_response_code(201);
    echo json_encode(["status" => "success", "message" => "Rating submitted successfully"]);
} else {
    http_response_code(503);
    echo json_encode(["status" => "error", "message" => "DB error: " . $conn->error]);
}

$conn->close();
?>
