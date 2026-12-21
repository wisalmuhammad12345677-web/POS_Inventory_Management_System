<?php
header("Content-Type: application/json");
// Same-origin requests via Vite proxy or hosted frontend.
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

require_once __DIR__ . "/../config/db.php";
require_once __DIR__ . "/../middleware/auth.php";

if (!isset($_SESSION["admin_id"], $_SESSION["store_id"])) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Not logged in."
    ]);
    exit;
}

$stmt = $conn->prepare(" 
    SELECT
        a.id,
        a.name,
        a.email,
        s.id AS store_id,
        s.store_name
    FROM admins a
    INNER JOIN stores s ON s.id = a.store_id
    WHERE a.id = ? AND s.id = ? AND s.status = 'active'
    LIMIT 1
");

$stmt->execute([
    $_SESSION["admin_id"],
    $_SESSION["store_id"]
]);

$admin = $stmt->fetch();

if (!$admin) {
    session_unset();
    session_destroy();

    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Session is invalid."
    ]);
    exit;
}

echo json_encode([
    "success" => true,
    "admin" => [
        "id" => (int) $admin["id"],
        "name" => $admin["name"],
        "email" => $admin["email"]
    ],
    "store" => [
        "id" => (int) $admin["store_id"],
        "name" => $admin["store_name"]
    ]
]);
