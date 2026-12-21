<?php
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") { http_response_code(204); exit; }

require_once __DIR__ . "/../config/db.php";
require_once __DIR__ . "/../middleware/auth.php";

function receiptResponse(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

try {
    $storeId = getStoreId();
    $saleId = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
    if (!$saleId || $saleId < 1) receiptResponse(422, ["success" => false, "message" => "A valid receipt number is required."]);

    $saleStmt = $conn->prepare("SELECT s.id, s.sale_date, s.status, s.subtotal, s.discount, s.tax, s.total_amount, s.payment_method, s.amount_paid, s.change_amount, COALESCE(s.cashier_name, e.name) AS cashier_name, COALESCE(c.name, 'Walk-in Customer') AS customer_name, st.store_name, st.address AS store_address, st.phone AS store_phone, st.logo_url, st.currency FROM sales s INNER JOIN stores st ON st.id = s.store_id LEFT JOIN customers c ON c.id = s.customer_id AND c.store_id = s.store_id LEFT JOIN employees e ON e.id = s.employee_id AND e.store_id = s.store_id WHERE s.id = ? AND s.store_id = ? LIMIT 1");
    $saleStmt->execute([$saleId, $storeId]);
    $sale = $saleStmt->fetch();
    if (!$sale) receiptResponse(404, ["success" => false, "message" => "Sale not found in your store."]);

    $itemsStmt = $conn->prepare("SELECT si.product_id, p.name AS product_name, si.quantity, si.unit_price, si.subtotal FROM sale_items si INNER JOIN sales s ON s.id = si.sale_id INNER JOIN products p ON p.id = si.product_id AND p.store_id = s.store_id WHERE si.sale_id = ? AND s.store_id = ? ORDER BY si.id");
    $itemsStmt->execute([$saleId, $storeId]);
    $sale["items"] = $itemsStmt->fetchAll();
    $sale["cashier_name"] = $sale["cashier_name"] ?: null;

    receiptResponse(200, ["success" => true, "receipt" => $sale]);
} catch (Throwable $e) {
    error_log("Receipt API Error: " . $e->getMessage());
    receiptResponse(500, ["success" => false, "message" => "Could not load receipt details."]);
}
