
<?php

header("Content-Type: application/json; charset=UTF-8");
// Same-origin requests via Vite proxy or hosted frontend.
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

require_once __DIR__ . "/../config/db.php";
require_once __DIR__ . "/../middleware/auth.php";

function sendResponse(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function getProductData(PDO $conn, int $storeId, array $data): array
{
    $name = trim($data["name"] ?? "");
    $sku = trim($data["sku"] ?? "");
    $price = $data["price"] ?? null;
    $costPrice = $data["cost_price"] ?? 0;
    $stock = $data["stock"] ?? 0;
    $lowStockLimit = $data["low_stock_limit"] ?? 10;
    $categoryId = $data["category_id"] ?? null;

    if (
        $name === "" ||
        $sku === "" ||
        !is_numeric($price) ||
        !is_numeric($costPrice) ||
        !is_numeric($stock) ||
        !is_numeric($lowStockLimit) ||
        (float)$price < 0 ||
        (float)$costPrice < 0 ||
        (float)$stock < 0 ||
        (float)$lowStockLimit < 0 ||
        (float)$price > 9999999999.99 ||
        (float)$costPrice > 9999999999.99 ||
        floor((float)$stock) != (float)$stock ||
        floor((float)$lowStockLimit) != (float)$lowStockLimit
    ) {
        sendResponse(422, [
            "success" => false,
            "message" => "Please provide valid product details."
        ]);
    }

    if ($categoryId !== null && $categoryId !== "") {
        if (
            filter_var($categoryId, FILTER_VALIDATE_INT) === false ||
            (int)$categoryId <= 0
        ) {
            sendResponse(422, [
                "success" => false,
                "message" => "Invalid category ID."
            ]);
        }

        $categoryId = (int)$categoryId;

        $categoryStmt = $conn->prepare("
            SELECT id
            FROM categories
            WHERE id = :id AND store_id = :store_id
            LIMIT 1
        ");

        $categoryStmt->execute([
            "id" => $categoryId,
            "store_id" => $storeId
        ]);

        if (!$categoryStmt->fetch()) {
            sendResponse(422, [
                "success" => false,
                "message" => "Category not found in your store."
            ]);
        }
    } else {
        $categoryId = null;
    }

    return [
        "name" => $name,
        "sku" => $sku,
        "price" => round((float)$price, 2),
        "cost_price" => round((float)$costPrice, 2),
        "stock" => (int)$stock,
        "low_stock_limit" => (int)$lowStockLimit,
        "category_id" => $categoryId
    ];
}

try {
    $storeId = getStoreId();
    $method = $_SERVER["REQUEST_METHOD"];

    // GET: Fetch products for this store only
    if ($method === "GET") {
        $availableOnly = ($_GET["available"] ?? "") === "1";
        $availabilityFilter = $availableOnly ? "AND p.stock > 0" : "";
        $stmt = $conn->prepare("
            SELECT
                p.id,
                p.name,
                p.sku,
                p.price,
                p.cost_price,
                p.stock,
                p.low_stock_limit,
                p.category_id,
                c.name AS category_name
            FROM products p
            LEFT JOIN categories c
                ON p.category_id = c.id
                AND c.store_id = p.store_id
            WHERE p.store_id = :store_id
            $availabilityFilter
            ORDER BY p.id DESC
        ");

        $stmt->execute(["store_id" => $storeId]);

        sendResponse(200, [
            "success" => true,
            "products" => $stmt->fetchAll()
        ]);
    }

    // Read JSON body for POST, PUT and DELETE
    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        sendResponse(400, [
            "success" => false,
            "message" => "Invalid JSON data."
        ]);
    }

    // POST: Add product
    if ($method === "POST") {
        $product = getProductData($conn, $storeId, $data);

        $stmt = $conn->prepare("
            INSERT INTO products (
                store_id,
                name,
                sku,
                price,
                cost_price,
                stock,
                low_stock_limit,
                category_id
            ) VALUES (
                :store_id,
                :name,
                :sku,
                :price,
                :cost_price,
                :stock,
                :low_stock_limit,
                :category_id
            )
        ");

        $stmt->execute([
            "store_id" => $storeId,
            "name" => $product["name"],
            "sku" => $product["sku"],
            "price" => $product["price"],
            "cost_price" => $product["cost_price"],
            "stock" => $product["stock"],
            "low_stock_limit" => $product["low_stock_limit"],
            "category_id" => $product["category_id"]
        ]);

        sendResponse(201, [
            "success" => true,
            "message" => "Product added successfully.",
            "product_id" => (int)$conn->lastInsertId()
        ]);
    }

    // PUT: Update product belonging to this store
    if ($method === "PUT") {
        $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);

        if ($id === false || $id <= 0) {
            sendResponse(422, [
                "success" => false,
                "message" => "Valid product ID is required."
            ]);
        }

        $product = getProductData($conn, $storeId, $data);

        $check = $conn->prepare("
            SELECT id
            FROM products
            WHERE id = :id AND store_id = :store_id
            LIMIT 1
        ");

        $check->execute([
            "id" => $id,
            "store_id" => $storeId
        ]);

        if (!$check->fetch()) {
            sendResponse(404, [
                "success" => false,
                "message" => "Product not found in your store."
            ]);
        }

        $stmt = $conn->prepare("
            UPDATE products
            SET
                name = :name,
                sku = :sku,
                price = :price,
                cost_price = :cost_price,
                stock = :stock,
                low_stock_limit = :low_stock_limit,
                category_id = :category_id
            WHERE id = :id
            AND store_id = :store_id
        ");

        $stmt->execute([
            "name" => $product["name"],
            "sku" => $product["sku"],
            "price" => $product["price"],
            "cost_price" => $product["cost_price"],
            "stock" => $product["stock"],
            "low_stock_limit" => $product["low_stock_limit"],
            "category_id" => $product["category_id"],
            "id" => $id,
            "store_id" => $storeId
        ]);

        sendResponse(200, [
            "success" => true,
            "message" => "Product updated successfully."
        ]);
    }

    // DELETE: Delete product only if it has no sales or purchase history
    if ($method === "DELETE") {
        $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);

        if ($id === false || $id <= 0) {
            sendResponse(422, [
                "success" => false,
                "message" => "Valid product ID is required."
            ]);
        }

        $check = $conn->prepare("
            SELECT id
            FROM products
            WHERE id = :id AND store_id = :store_id
            LIMIT 1
        ");

        $check->execute([
            "id" => $id,
            "store_id" => $storeId
        ]);

        if (!$check->fetch()) {
            sendResponse(404, [
                "success" => false,
                "message" => "Product not found in your store."
            ]);
        }

        // Protect existing sales history
        $salesCheck = $conn->prepare("
            SELECT COUNT(*)
            FROM sale_items si
            INNER JOIN sales s ON s.id = si.sale_id
            WHERE si.product_id = :product_id
            AND s.store_id = :store_id
        ");

        $salesCheck->execute([
            "product_id" => $id,
            "store_id" => $storeId
        ]);

        // Protect existing purchase history
        $purchaseCheck = $conn->prepare("
            SELECT COUNT(*)
            FROM purchase_items pi
            INNER JOIN purchases p ON p.id = pi.purchase_id
            WHERE pi.product_id = :product_id
            AND p.store_id = :store_id
        ");

        $purchaseCheck->execute([
            "product_id" => $id,
            "store_id" => $storeId
        ]);

        if (
            (int)$salesCheck->fetchColumn() > 0 ||
            (int)$purchaseCheck->fetchColumn() > 0
        ) {
            sendResponse(409, [
                "success" => false,
                "message" => "This product has sales or purchase history and cannot be deleted. You can edit the product instead."
            ]);
        }

        $delete = $conn->prepare("
            DELETE FROM products
            WHERE id = :id AND store_id = :store_id
        ");

        $delete->execute([
            "id" => $id,
            "store_id" => $storeId
        ]);

        sendResponse(200, [
            "success" => true,
            "message" => "Product deleted successfully."
        ]);
    }

    sendResponse(405, [
        "success" => false,
        "message" => "Method not allowed."
    ]);

} catch (PDOException $e) {
    error_log("Products API Database Error: " . $e->getMessage());

    if ($e->getCode() === "23000") {
        sendResponse(409, [
            "success" => false,
            "message" => "This SKU already exists or the selected category is invalid."
        ]);
    }

    sendResponse(500, [
        "success" => false,
        "message" => "Database operation failed."
    ]);

} catch (Throwable $e) {
    error_log("Products API Error: " . $e->getMessage());

    sendResponse(500, [
        "success" => false,
        "message" => "Authentication or server error."
    ]);
}
