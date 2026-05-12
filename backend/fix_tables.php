<?php
require_once 'config/db.php';

// 1. Add vehicle_type to rides
$res1 = $conn->query("SHOW COLUMNS FROM rides LIKE 'vehicle_type'");
if ($res1 && $res1->num_rows == 0) {
    $conn->query("ALTER TABLE rides ADD COLUMN vehicle_type ENUM('Auto', 'Mini', 'Prime', 'Bike') DEFAULT 'Mini' AFTER drop_address");
    echo "Rides table updated. ";
}

// 2. Update drivers enum
$conn->query("ALTER TABLE drivers MODIFY COLUMN vehicle_type ENUM('Auto', 'Mini', 'Prime', 'Bike') DEFAULT 'Mini'");
echo "Drivers table updated. ";

// 3. Add email to users
$res2 = $conn->query("SHOW COLUMNS FROM users LIKE 'email'");
if ($res2 && $res2->num_rows == 0) {
    $conn->query("ALTER TABLE users ADD COLUMN email VARCHAR(100) AFTER name");
    echo "Users table updated. ";
}

echo "Database fix complete!";
?>
