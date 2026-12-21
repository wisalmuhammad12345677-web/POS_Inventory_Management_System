
<?php

header("Content-Type: application/json; charset=UTF-8");
// Same-origin requests via Vite proxy or hosted frontend.
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

require_once __DIR__ . "/config/db.php";

$response = [
    "success" => true,
    "message" => "CHAMPREP LLC API is running!",
    "database" => "Connected",
    "version" => "1.0"
];

echo json_encode($response);

?>
