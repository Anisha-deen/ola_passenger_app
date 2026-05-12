<?php
require_once '../../config/db.php';

function checkTableStructure($conn, $tableName) {
    echo "<h3>Structure of table: $tableName</h3>";
    $result = $conn->query("DESCRIBE $tableName");
    if (!$result) {
        echo "Error describing $tableName: " . $conn->error . "<br>";
        return;
    }
    echo "<table border='1'><tr><th>Field</th><th>Type</th><th>Null</th><th>Key</th><th>Default</th><th>Extra</th></tr>";
    while ($row = $result->fetch_assoc()) {
        echo "<tr><td>{$row['Field']}</td><td>{$row['Type']}</td><td>{$row['Null']}</td><td>{$row['Key']}</td><td>{$row['Default']}</td><td>{$row['Extra']}</td></tr>";
    }
    echo "</table><br>";
}

function checkUserOne($conn) {
    echo "<h3>Check for User ID 1</h3>";
    $result = $conn->query("SELECT * FROM users WHERE id = 1");
    if ($result && $result->num_rows > 0) {
        $user = $result->fetch_assoc();
        echo "User 1 exists: " . $user['name'] . " (" . $user['phone'] . ")<br>";
    } else {
        echo "User 1 DOES NOT EXIST.<br>";
    }
}

checkTableStructure($conn, 'users');
checkTableStructure($conn, 'rides');
checkUserOne($conn);
?>
