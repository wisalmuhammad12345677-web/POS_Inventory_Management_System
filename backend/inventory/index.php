<?php
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

require_once __DIR__ . "/../config/db.php";
require_once __DIR__ . "/../middleware/auth.php";

function inventoryResponse(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

try {
    $storeId = getStoreId();

    if ($_SERVER["REQUEST_METHOD"] === "GET") {
        $stmt = $conn->prepare("SELECT p.id, p.name, p.sku, p.stock, p.low_stock_limit AS minStock, p.category_id, c.name AS category FROM products p LEFT JOIN categories c ON c.id = p.category_id AND c.store_id = p.store_id WHERE p.store_id = ? ORDER BY p.name");
        $stmt->execute([$storeId]);
        inventoryResponse(200, ["success" => true, "inventory" => $stmt->fetchAll()]);
    }

    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        inventoryResponse(405, ["success" => false, "message" => "Method not allowed."]);
    }

    $input = json_decode(file_get_contents("php://input"), true);
    if (!is_array($input)) {
        inventoryResponse(400, ["success" => false, "message" => "Invalid request data."]);
    }
    $id = filter_var($input["product_id"] ?? null, FILTER_VALIDATE_INT);
    $quantity = filter_var($input["quantity"] ?? null, FILTER_VALIDATE_INT);
    $action = $input["action"] ?? "";
    if (!$id || $id < 1 || !$quantity || $quantity < 1 || !in_array($action, ["add", "remove"], true)) {
        inventoryResponse(422, ["success" => false, "message" => "Provide a valid product, action, and positive whole quantity."]);
    }

    $conn->beginTransaction();
    $sql = $action === "add"
        ? "UPDATE products SET stock = stock + ? WHERE id = ? AND store_id = ?"
        : "UPDATE products SET stock = stock - ? WHERE id = ? AND store_id = ? AND stock >= ?";
    $stmt = $conn->prepare($sql);
    $params = [$quantity, $id, $storeId];
    if ($action === "remove") $params[] = $quantity;
    $stmt->execute($params);

    if ($stmt->rowCount() !== 1) {
        $exists = $conn->prepare("SELECT stock FROM products WHERE id = ? AND store_id = ?");
        $exists->execute([$id, $storeId]);
        $currentStock = $exists->fetchColumn();
        $conn->rollBack();
        if ($currentStock === false) inventoryResponse(404, ["success" => false, "message" => "Product not found in your store."]);
        inventoryResponse(422, ["success" => false, "message" => "Cannot remove more stock than is available."]);
    }

    $stock = $conn->prepare("SELECT stock FROM products WHERE id = ? AND store_id = ?");
    $stock->execute([$id, $storeId]);
    $newStock = (int) $stock->fetchColumn();
    $conn->commit();
    inventoryResponse(200, ["success" => true, "message" => "Stock adjusted successfully.", "stock" => $newStock]);
} catch (Throwable $e) {
    if ($conn->inTransaction()) $conn->rollBack();
    error_log("Inventory API Error: " . $e->getMessage());
    inventoryResponse(500, ["success" => false, "message" => "Inventory operation failed."]);
}
