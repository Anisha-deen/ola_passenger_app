<?php
require_once 'config/db.php';

$sql = "ALTER TABLE users ADD COLUMN ride_otp VARCHAR(4) AFTER phone";

if ($conn->query($sql) === TRUE) {
    echo "Column ride_otp added successfully\n";
} else {
    echo "Error adding column: " . $conn->error . "\n";
}

$conn->close();
?>
