<?php
require_once 'c:/xampp/htdocs/backend/api/config/db.php';

$sql = "ALTER TABLE rides 
ADD COLUMN driver_rating TINYINT NULL DEFAULT NULL,
ADD COLUMN driver_feedback TEXT NULL DEFAULT NULL,
ADD COLUMN rating_skipped BOOLEAN DEFAULT 0";

if ($conn->query($sql) === TRUE) {
    echo "Table rides updated successfully with driver_rating, driver_feedback, and rating_skipped columns.";
} else {
    echo "Error updating table: " . $conn->error;
}

$conn->close();
?>
