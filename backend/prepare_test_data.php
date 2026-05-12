<?php
require_once 'config/db.php';

// Ensure User 1 exists
$checkUser = $conn->query("SELECT id FROM users WHERE id = 1");
if ($checkUser->num_rows == 0) {
    echo "Inserting test user ID 1...<br>";
    $conn->query("INSERT IGNORE INTO users (id, name, phone) VALUES (1, 'Test Rider', '9876543210')");
} else {
    echo "User 1 already exists.<br>";
}

// Ensure at least one Driver exists for assignment tests
$checkDriver = $conn->query("SELECT id FROM drivers WHERE id = 1");
if ($checkDriver->num_rows == 0) {
    echo "Inserting test driver ID 1...<br>";
    $conn->query("INSERT IGNORE INTO drivers (id, name, phone, vehicle_type, vehicle_number, status) 
                  VALUES (1, 'Rajesh Kumar', '9988776655', 'Mini', 'MH 12 AB 3456', 'available')");
} else {
    echo "Driver 1 already exists.<br>";
}

echo "Database preparation complete.";
?>
