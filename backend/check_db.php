<?php
require_once 'config/db.php';
$result = $conn->query("SHOW COLUMNS FROM rides LIKE 'vehicle_type'");
if ($result && $result->num_rows > 0) {
    echo "COLUMN EXISTS";
} else {
    echo "COLUMN MISSING";
}
?>
