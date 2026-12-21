
<?php

header("Content-Type: application/json; charset=UTF-8");
// Same-origin requests via Vite proxy or hosted frontend.
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

require_once __DIR__ . "/../config/db.php";

function registerResponse(int $status, string $message, array $data = []): void
{
    http_response_code($status);
    echo json_encode([
        "success" => $status >= 200 && $status < 300,
        "message" => $message,
        "data" => $data
    ]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    registerResponse(405, "Method not allowed.");
}

try {
    $input = json_decode(file_get_contents("php://input"), true);

    if (!is_array($input)) {
        registerResponse(400, "Invalid request data.");
    }

    // Store information
    $storeName = trim($input["storeName"] ?? "");
    $ownerName = trim($input["ownerName"] ?? "");
    $storeEmail = strtolower(trim($input["storeEmail"] ?? ""));
    $phone = trim($input["phone"] ?? "");
    $address = trim($input["address"] ?? "");
    $currency = strtoupper(trim($input["currency"] ?? "PKR"));

    // Admin information
    $adminName = trim($input["adminName"] ?? "");
    $adminEmail = strtolower(trim($input["adminEmail"] ?? ""));
    $password = $input["password"] ?? "";

    // Validation
    if (
        $storeName === "" ||
        $ownerName === "" ||
        $adminName === "" ||
        $storeEmail === "" ||
        $adminEmail === "" ||
        $password === ""
    ) {
        registerResponse(422, "Please fill in all required fields.");
    }

    if (!filter_var($storeEmail, FILTER_VALIDATE_EMAIL)) {
        registerResponse(422, "Invalid store email address.");
    }

    if (!filter_var($adminEmail, FILTER_VALIDATE_EMAIL)) {
        registerResponse(422, "Invalid admin email address.");
    }

    if (strlen($password) < 8) {
        registerResponse(422, "Password must contain at least 8 characters.");
    }

    if (!in_array($currency, ["PKR", "USD", "EUR", "GBP"], true)) {
        registerResponse(422, "Invalid currency.");
    }

    // Give the user a clear conflict before any writes; unique indexes remain
    // the final protection against concurrent registrations.
    $duplicateStmt = $conn->prepare("SELECT email FROM stores WHERE email = :store_email UNION ALL SELECT email FROM admins WHERE email = :admin_email LIMIT 1");
    $duplicateStmt->execute([
        "store_email" => $storeEmail,
        "admin_email" => $adminEmail
    ]);
    if ($duplicateStmt->fetchColumn() !== false) {
        registerResponse(409, "That store or admin email is already registered. Use a different email address.");
    }

    // Securely hash password
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);

    $conn->beginTransaction();

    // Create new store
    $storeStmt = $conn->prepare("
        INSERT INTO stores (
            store_name,
            owner_name,
            email,
            phone,
            address,
            currency,
            tax_rate,
            status
        ) VALUES (
            :store_name,
            :owner_name,
            :email,
            :phone,
            :address,
            :currency,
            0,
            'active'
        )
    ");

    $storeStmt->execute([
        "store_name" => $storeName,
        "owner_name" => $ownerName,
        "email" => $storeEmail,
        "phone" => $phone,
        "address" => $address,
        "currency" => $currency
    ]);

    $storeId = (int) $conn->lastInsertId();

    // Create Admin account for this store
    $adminStmt = $conn->prepare("
        INSERT INTO admins (
            store_id,
            name,
            email,
            password
        ) VALUES (
            :store_id,
            :name,
            :email,
            :password
        )
    ");

    $adminStmt->execute([
        "store_id" => $storeId,
        "name" => $adminName,
        "email" => $adminEmail,
        "password" => $passwordHash
    ]);

    // Save default store settings
    $settingsStmt = $conn->prepare("
        INSERT INTO settings (
            store_id,
            setting_key,
            setting_value
        ) VALUES (
            :store_id,
            :setting_key,
            :setting_value
        )
    ");

    $defaultSettings = [
        "low_stock" => "10",
        "notification_low_stock" => "1",
        "notification_sales" => "1",
        "notification_purchases" => "0"
    ];

    foreach ($defaultSettings as $key => $value) {
        $settingsStmt->execute([
            "store_id" => $storeId,
            "setting_key" => $key,
            "setting_value" => $value
        ]);
    }

    $conn->commit();

    registerResponse(201, "Store and Admin account created successfully.", [
        "store_id" => $storeId,
        "store_name" => $storeName,
        "admin_name" => $adminName,
        "admin_email" => $adminEmail
    ]);

} catch (PDOException $e) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    if ($e->getCode() === "23000") {
        registerResponse(
            409,
            "That store or admin email is already registered. Use a different email address."
        );
    }

    error_log("Registration Error: " . $e->getMessage());

    registerResponse(500, "Registration failed due to a database error.");

} catch (Throwable $e) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    error_log("Registration Error: " . $e->getMessage());

    registerResponse(500, "Something went wrong.");
}
