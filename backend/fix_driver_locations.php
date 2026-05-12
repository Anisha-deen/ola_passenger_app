<?php
require_once 'c:/xampp/htdocs/backend/api/config/db.php';

$sql = "ALTER TABLE drivers 
MODIFY current_lat DOUBLE NULL DEFAULT NULL,
MODIFY current_lng DOUBLE NULL DEFAULT NULL";

if ($conn->query($sql) === TRUE) {
    echo "Table drivers updated successfully: current_lat and current_lng modified to NULL with no default.";
} else {
    echo "Error updating table: " . $conn->error;
}

$conn->close();
?>
