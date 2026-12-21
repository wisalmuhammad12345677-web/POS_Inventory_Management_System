
<?php

header("Content-Type: application/json");
// Same-origin requests via Vite proxy or hosted frontend.
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

require_once __DIR__ . "/../config/db.php";
require_once __DIR__ . "/../middleware/auth.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed."
    ]);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request data."
    ]);
    exit;
}

$email = trim($data["email"] ?? "");
$password = $data["password"] ?? "";

if ($email === "" || $password === "") {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Email and password are required."
    ]);
    exit;
}

$stmt = $conn->prepare("
    SELECT
        a.id,
        a.store_id,
        a.name,
        a.email,
        a.password,
        s.store_name,
        s.status
    FROM admins a
    INNER JOIN stores s ON s.id = a.store_id
    WHERE a.email = ?
    LIMIT 1
");

$stmt->execute([$email]);
$admin = $stmt->fetch();

if (
    !$admin ||
    !password_verify($password, $admin["password"]) ||
    $admin["status"] !== "active"
) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Invalid email or password."
    ]);
    exit;
}

session_regenerate_id(true);

$_SESSION["admin_id"] = (int) $admin["id"];
$_SESSION["store_id"] = (int) $admin["store_id"];
$_SESSION["admin_name"] = $admin["name"];
$_SESSION["admin_email"] = $admin["email"];

echo json_encode([
    "success" => true,
    "message" => "Login successful.",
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
