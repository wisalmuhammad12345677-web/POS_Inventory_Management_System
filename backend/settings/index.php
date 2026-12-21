
<?php
header("Content-Type: application/json; charset=UTF-8");
// Same-origin requests via Vite proxy or hosted frontend.
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, PUT, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

require_once __DIR__ . "/../config/db.php";
require_once __DIR__ . "/../middleware/auth.php";

$storeId = getStoreId();

function respond($success, $message, $data = [], $status = 200) {
    http_response_code($status);
    echo json_encode([
        "success" => $success,
        "message" => $message,
        "data" => $data
    ]);
    exit;
}

try {
    if ($_SERVER["REQUEST_METHOD"] === "GET") {
        $stmt = $conn->prepare("
            SELECT
                store_name,
                owner_name,
                email,
                phone,
                address,
                logo_url,
                currency,
                tax_rate
            FROM stores
            WHERE id = :store_id
            LIMIT 1
        ");

        $stmt->execute(["store_id" => $storeId]);
        $store = $stmt->fetch();

        if (!$store) {
            respond(false, "Store not found.", [], 404);
        }

        $settingsStmt = $conn->prepare("
            SELECT setting_key, setting_value
            FROM settings
            WHERE store_id = :store_id
        ");

        $settingsStmt->execute(["store_id" => $storeId]);

        $extraSettings = [];

        foreach ($settingsStmt->fetchAll() as $row) {
            $extraSettings[$row["setting_key"]] = $row["setting_value"];
        }

        $store["low_stock"] = $extraSettings["low_stock"] ?? "10";

        $store["notifications"] = [
            "lowStock" => ($extraSettings["notification_low_stock"] ?? "1") === "1",
            "sales" => ($extraSettings["notification_sales"] ?? "1") === "1",
            "purchases" => ($extraSettings["notification_purchases"] ?? "0") === "1"
        ];

        respond(true, "Settings loaded successfully.", $store);
    }

    if ($_SERVER["REQUEST_METHOD"] === "PUT") {
        $input = json_decode(file_get_contents("php://input"), true);

        if (!is_array($input)) {
            respond(false, "Invalid request data.", [], 400);
        }

        $storeName = trim($input["storeName"] ?? "");
        $ownerName = trim($input["ownerName"] ?? "");
        $email = trim($input["email"] ?? "");
        $phone = trim($input["phone"] ?? "");
        $address = trim($input["address"] ?? "");
        $logoUrl = trim($input["logoUrl"] ?? "");
        $currency = strtoupper(trim($input["currency"] ?? ""));
        $taxRate = $input["taxRate"] ?? null;
        $lowStock = $input["lowStock"] ?? null;
        $notifications = $input["notifications"] ?? [];

        if ($storeName === "" || $ownerName === "") {
            respond(false, "Store name and owner name are required.", [], 422);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            respond(false, "Please enter a valid email address.", [], 422);
        }

        if ($logoUrl !== "" && (!filter_var($logoUrl, FILTER_VALIDATE_URL) || !in_array(strtolower(parse_url($logoUrl, PHP_URL_SCHEME) ?: ""), ["http", "https"], true))) {
            respond(false, "Please enter a valid HTTP or HTTPS logo URL.", [], 422);
        }

        if (!in_array($currency, ["PKR", "USD", "EUR", "GBP"], true)) {
            respond(false, "Invalid currency.", [], 422);
        }

        if (!is_numeric($taxRate) || $taxRate < 0 || $taxRate > 100) {
            respond(false, "Tax rate must be between 0 and 100.", [], 422);
        }

        if (!is_numeric($lowStock) || $lowStock < 0) {
            respond(false, "Low stock quantity must be zero or greater.", [], 422);
        }

        $conn->beginTransaction();

        $update = $conn->prepare("
            UPDATE stores
            SET
                store_name = :store_name,
                owner_name = :owner_name,
                email = :email,
                phone = :phone,
                address = :address,
                logo_url = :logo_url,
                currency = :currency,
                tax_rate = :tax_rate
            WHERE id = :store_id
        ");

        $update->execute([
            "store_name" => $storeName,
            "owner_name" => $ownerName,
            "email" => $email,
            "phone" => $phone,
            "address" => $address,
            "logo_url" => $logoUrl !== "" ? $logoUrl : null,
            "currency" => $currency,
            "tax_rate" => $taxRate,
            "store_id" => $storeId
        ]);

        $values = [
            "low_stock" => (string) (int) $lowStock,
            "notification_low_stock" => !empty($notifications["lowStock"]) ? "1" : "0",
            "notification_sales" => !empty($notifications["sales"]) ? "1" : "0",
            "notification_purchases" => !empty($notifications["purchases"]) ? "1" : "0"
        ];

        $saveSetting = $conn->prepare("
            INSERT INTO settings (store_id, setting_key, setting_value)
            VALUES (:store_id, :setting_key, :setting_value)
            ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
        ");

        foreach ($values as $key => $value) {
            $saveSetting->execute([
                "store_id" => $storeId,
                "setting_key" => $key,
                "setting_value" => $value
            ]);
        }

        $conn->commit();

        respond(true, "Settings saved successfully.");
    }

    respond(false, "Method not allowed.", [], 405);

} catch (PDOException $e) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    if ($e->getCode() === "23000") {
        respond(false, "This email address is already used by another store.", [], 409);
    }

    respond(false, "Database error occurred.", [], 500);

} catch (Throwable $e) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    respond(false, "Something went wrong.", [], 500);
}
