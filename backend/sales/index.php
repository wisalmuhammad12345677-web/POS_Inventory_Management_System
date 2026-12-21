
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

$storeId = getStoreId();

function sendResponse($success, $message, $data = null, $status = 200)
{
    http_response_code($status);

    $response = [
        "success" => $success,
        "message" => $message
    ];

    if ($data !== null) {
        $response["data"] = $data;
    }

    echo json_encode($response);
    exit;
}

function validateSaleItems($items)
{
    if (!is_array($items) || count($items) === 0) {
        throw new Exception("Add at least one product.");
    }

    $normalized = [];

    foreach ($items as $item) {
        $productId = filter_var(
            $item["product_id"] ?? null,
            FILTER_VALIDATE_INT
        );

        $quantity = filter_var(
            $item["quantity"] ?? null,
            FILTER_VALIDATE_INT
        );

        if (!$productId || !$quantity || $quantity < 1) {
            throw new Exception("Invalid product or quantity.");
        }

        // Combine duplicate products into one item.
        if (!isset($normalized[$productId])) {
            $normalized[$productId] = 0;
        }

        $normalized[$productId] += $quantity;
    }

    $result = [];

    foreach ($normalized as $productId => $quantity) {
        $result[] = [
            "product_id" => (int) $productId,
            "quantity" => $quantity
        ];
    }

    return $result;
}

function validateSaleRelations(
    $conn,
    $storeId,
    $customerId,
    $employeeId
) {
    if ($customerId !== null && $customerId !== "") {
        $stmt = $conn->prepare(
            "SELECT id FROM customers
             WHERE id = ? AND store_id = ?"
        );

        $stmt->execute([$customerId, $storeId]);

        if (!$stmt->fetch()) {
            throw new Exception(
                "Customer not found in this store."
            );
        }
    }

    if ($employeeId !== null && $employeeId !== "") {
        $stmt = $conn->prepare(
            "SELECT id FROM employees
             WHERE id = ? AND store_id = ?"
        );

        $stmt->execute([$employeeId, $storeId]);

        if (!$stmt->fetch()) {
            throw new Exception(
                "Employee not found in this store."
            );
        }
    }
}

function restoreSaleStock(
    $conn,
    $storeId,
    $saleItems
) {
    $stmt = $conn->prepare(
        "UPDATE products
         SET stock = stock + ?
         WHERE id = ? AND store_id = ?"
    );

    foreach ($saleItems as $item) {
        $stmt->execute([
            $item["quantity"],
            $item["product_id"],
            $storeId
        ]);

        if ($stmt->rowCount() !== 1) {
            throw new Exception(
                "Could not restore product stock."
            );
        }
    }
}

function prepareSaleItems(
    $conn,
    $storeId,
    $items,
    $status
) {
    $prepared = [];
    $subtotal = 0;

    $productStmt = $conn->prepare(
        "SELECT id, name, price, stock
         FROM products
         WHERE id = ? AND store_id = ?
         FOR UPDATE"
    );

    foreach ($items as $item) {
        $productStmt->execute([
            $item["product_id"],
            $storeId
        ]);

        $product = $productStmt->fetch();

        if (!$product) {
            throw new Exception(
                "A product does not belong to this store."
            );
        }

        $quantity = (int) $item["quantity"];

        if (
            $status === "Completed" &&
            (int) $product["stock"] < $quantity
        ) {
            throw new Exception(
                "Insufficient stock for " . $product["name"]
            );
        }

        $unitPrice = (float) $product["price"];
        $lineSubtotal = round($unitPrice * $quantity, 2);

        $subtotal += $lineSubtotal;

        $prepared[] = [
            "product_id" => (int) $product["id"],
            "quantity" => $quantity,
            "unit_price" => $unitPrice,
            "subtotal" => $lineSubtotal
        ];
    }

    return [
        "items" => $prepared,
        "subtotal" => round($subtotal, 2)
    ];
}

function insertSaleItems($conn, $saleId, $items)
{
    $stmt = $conn->prepare(
        "INSERT INTO sale_items
        (sale_id, product_id, quantity, unit_price, subtotal)
        VALUES (?, ?, ?, ?, ?)"
    );

    foreach ($items as $item) {
        $stmt->execute([
            $saleId,
            $item["product_id"],
            $item["quantity"],
            $item["unit_price"],
            $item["subtotal"]
        ]);
    }
}

function deductSaleStock(
    $conn,
    $storeId,
    $items,
    $status
) {
    if ($status !== "Completed") {
        return;
    }

    $stmt = $conn->prepare(
        "UPDATE products
         SET stock = stock - ?
         WHERE id = ? AND store_id = ? AND stock >= ?"
    );

    foreach ($items as $item) {
        $quantity = $item["quantity"];

        $stmt->execute([
            $quantity,
            $item["product_id"],
            $storeId,
            $quantity
        ]);

        if ($stmt->rowCount() !== 1) {
            throw new Exception(
                "Stock changed or is insufficient. Please try again."
            );
        }
    }
}

try {

    $method = $_SERVER["REQUEST_METHOD"];

    // ==========================================
    // GET: FETCH STORE SALES
    // ==========================================

    if ($method === "GET") {

        $stmt = $conn->prepare(
            "SELECT
                s.id,
                s.customer_id,
                COALESCE(c.name, 'Walk-in Customer') AS customer,
                s.employee_id,
                DATE(s.sale_date) AS date,
                COUNT(si.id) AS items,
                s.subtotal,
                s.discount,
                s.tax,
                s.payment_method AS payment,
                s.total_amount AS total,
                s.amount_paid,
                s.change_amount,
                s.cashier_name,
                s.status
             FROM sales s
             LEFT JOIN customers c
                ON c.id = s.customer_id
                AND c.store_id = s.store_id
             LEFT JOIN sale_items si
                ON si.sale_id = s.id
             WHERE s.store_id = ?
             GROUP BY
                s.id,
                s.customer_id,
                c.name,
                s.employee_id,
                s.sale_date,
                s.subtotal,
                s.discount,
                s.tax,
                s.amount_paid,
                s.change_amount,
                s.cashier_name,
                s.payment_method,
                s.total_amount,
                s.status
             ORDER BY s.id DESC"
        );

        $stmt->execute([$storeId]);
        $sales = $stmt->fetchAll();

        // Fetch individual product details for each sale.
        $itemStmt = $conn->prepare(
            "SELECT
                si.id,
                si.product_id,
                p.name AS product_name,
                si.quantity,
                si.unit_price,
                si.subtotal
             FROM sale_items si
             INNER JOIN sales s ON s.id = si.sale_id
             INNER JOIN products p
                ON p.id = si.product_id
                AND p.store_id = s.store_id
             WHERE si.sale_id = ?
             AND s.store_id = ?"
        );

        foreach ($sales as &$sale) {
            $itemStmt->execute([
                $sale["id"],
                $storeId
            ]);

            $sale["sale_items"] = $itemStmt->fetchAll();
        }

        unset($sale);

        sendResponse(
            true,
            "Sales fetched successfully.",
            $sales
        );
    }

    // ==========================================
    // POST: CREATE SALE
    // ==========================================

    if ($method === "POST") {

        $input = json_decode(
            file_get_contents("php://input"),
            true
        );

        if (!is_array($input)) {
            sendResponse(false, "Invalid request data.", null, 400);
        }

        $customerId = $input["customer_id"] ?? null;
        $employeeId = $input["employee_id"] ?? null;
        $paymentMethod = $input["payment_method"] ?? "Cash";
        $status = $input["status"] ?? "Completed";
        $discount = $input["discount"] ?? 0;
        $tax = $input["tax"] ?? 0;

        if ($customerId === "") {
            $customerId = null;
        }

        if ($employeeId === "") {
            $employeeId = null;
        }

        if (!in_array($paymentMethod, ["Cash", "Card", "Other"], true)) {
            sendResponse(false, "Invalid payment method.", null, 400);
        }

        if (!in_array($status, ["Completed", "Pending", "Cancelled"], true)) {
            sendResponse(false, "Invalid sale status.", null, 400);
        }

        if (
            !is_numeric($discount) ||
            !is_numeric($tax) ||
            $discount < 0 ||
            $tax < 0
        ) {
            sendResponse(false, "Invalid discount or tax.", null, 400);
        }

        $discount = round((float) $discount, 2);
        $tax = round((float) $tax, 2);

        $items = validateSaleItems($input["items"] ?? []);

        $conn->beginTransaction();

        validateSaleRelations(
            $conn,
            $storeId,
            $customerId,
            $employeeId
        );

        $prepared = prepareSaleItems(
            $conn,
            $storeId,
            $items,
            $status
        );

        $subtotal = $prepared["subtotal"];
        $saleItems = $prepared["items"];

        if ($discount > $subtotal) {
            throw new Exception(
                "Discount cannot be greater than subtotal."
            );
        }

        $total = round(
            max(0, $subtotal - $discount + $tax),
            2
        );

        $amountPaid = $status === "Completed"
            ? ($paymentMethod === "Cash" ? ($input["amount_paid"] ?? $total) : $total)
            : null;
        if ($status === "Completed" && (!is_numeric($amountPaid) || (float) $amountPaid < $total)) {
            throw new Exception("Amount paid must be at least the sale total.");
        }
        $amountPaid = $amountPaid === null ? null : round((float) $amountPaid, 2);
        $changeAmount = $amountPaid === null ? null : round(max(0, $amountPaid - $total), 2);

        $stmt = $conn->prepare(
            "INSERT INTO sales
            (
                store_id,
                customer_id,
                employee_id,
                subtotal,
                discount,
                tax,
                total_amount,
                cashier_name,
                amount_paid,
                change_amount,
                payment_method,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        );

        $stmt->execute([
            $storeId,
            $customerId,
            $employeeId,
            $subtotal,
            $discount,
            $tax,
            $total,
            $_SESSION["admin_name"] ?? null,
            $amountPaid,
            $changeAmount,
            $paymentMethod,
            $status
        ]);

        $saleId = (int) $conn->lastInsertId();

        insertSaleItems($conn, $saleId, $saleItems);

        deductSaleStock(
            $conn,
            $storeId,
            $saleItems,
            $status
        );

        $conn->commit();

        sendResponse(true, "Sale created successfully.", [
            "sale_id" => $saleId,
            "subtotal" => $subtotal,
            "discount" => $discount,
            "tax" => $tax,
            "total" => $total,
            "status" => $status
        ], 201);
    }

    // ==========================================
    // PUT: EDIT SALE
    // ==========================================

    if ($method === "PUT") {

        $input = json_decode(
            file_get_contents("php://input"),
            true
        );

        $saleId = filter_var(
            $input["id"] ?? null,
            FILTER_VALIDATE_INT
        );

        if (!$saleId) {
            sendResponse(false, "Valid sale ID is required.", null, 400);
        }

        $customerId = $input["customer_id"] ?? null;
        $employeeId = $input["employee_id"] ?? null;
        $paymentMethod = $input["payment_method"] ?? "Cash";
        $status = $input["status"] ?? "Completed";
        $discount = $input["discount"] ?? 0;
        $tax = $input["tax"] ?? 0;

        if ($customerId === "") {
            $customerId = null;
        }

        if ($employeeId === "") {
            $employeeId = null;
        }

        if (!in_array($paymentMethod, ["Cash", "Card", "Other"], true)) {
            sendResponse(false, "Invalid payment method.", null, 400);
        }

        if (!in_array($status, ["Completed", "Pending", "Cancelled"], true)) {
            sendResponse(false, "Invalid sale status.", null, 400);
        }

        if (
            !is_numeric($discount) ||
            !is_numeric($tax) ||
            $discount < 0 ||
            $tax < 0
        ) {
            sendResponse(false, "Invalid discount or tax.", null, 400);
        }

        $discount = round((float) $discount, 2);
        $tax = round((float) $tax, 2);

        $items = validateSaleItems($input["items"] ?? []);

        $conn->beginTransaction();

        // Lock and verify the sale belongs to this store.
        $stmt = $conn->prepare(
            "SELECT id, status
             FROM sales
             WHERE id = ? AND store_id = ?
             FOR UPDATE"
        );

        $stmt->execute([$saleId, $storeId]);
        $oldSale = $stmt->fetch();

        if (!$oldSale) {
            throw new Exception("Sale not found in this store.");
        }

        validateSaleRelations(
            $conn,
            $storeId,
            $customerId,
            $employeeId
        );

        // Get previous sale items.
        $stmt = $conn->prepare(
            "SELECT
                si.product_id,
                SUM(si.quantity) AS quantity
             FROM sale_items si
             WHERE si.sale_id = ?
             GROUP BY si.product_id"
        );

        $stmt->execute([$saleId]);
        $oldItems = $stmt->fetchAll();

        // Restore stock from the old completed sale.
        if ($oldSale["status"] === "Completed") {
            restoreSaleStock(
                $conn,
                $storeId,
                $oldItems
            );
        }

        // Validate new items and current stock.
        $prepared = prepareSaleItems(
            $conn,
            $storeId,
            $items,
            $status
        );

        $subtotal = $prepared["subtotal"];
        $saleItems = $prepared["items"];

        if ($discount > $subtotal) {
            throw new Exception(
                "Discount cannot be greater than subtotal."
            );
        }

        $total = round(
            max(0, $subtotal - $discount + $tax),
            2
        );

        $amountPaid = $status === "Completed"
            ? ($paymentMethod === "Cash" ? ($input["amount_paid"] ?? $total) : $total)
            : null;
        if ($status === "Completed" && (!is_numeric($amountPaid) || (float) $amountPaid < $total)) {
            throw new Exception("Amount paid must be at least the sale total.");
        }
        $amountPaid = $amountPaid === null ? null : round((float) $amountPaid, 2);
        $changeAmount = $amountPaid === null ? null : round(max(0, $amountPaid - $total), 2);

        // Update sale header.
        $stmt = $conn->prepare(
            "UPDATE sales
             SET customer_id = ?,
                 employee_id = ?,
                 subtotal = ?,
                 discount = ?,
                 tax = ?,
                 total_amount = ?,
                 cashier_name = COALESCE(cashier_name, ?),
                 amount_paid = ?,
                 change_amount = ?,
                 payment_method = ?,
                 status = ?
             WHERE id = ? AND store_id = ?"
        );

        $stmt->execute([
            $customerId,
            $employeeId,
            $subtotal,
            $discount,
            $tax,
            $total,
            $_SESSION["admin_name"] ?? null,
            $amountPaid,
            $changeAmount,
            $paymentMethod,
            $status,
            $saleId,
            $storeId
        ]);

        // Replace old sale items.
        $stmt = $conn->prepare(
            "DELETE FROM sale_items WHERE sale_id = ?"
        );

        $stmt->execute([$saleId]);

        insertSaleItems(
            $conn,
            $saleId,
            $saleItems
        );

        // Apply stock deduction for new completed sale.
        deductSaleStock(
            $conn,
            $storeId,
            $saleItems,
            $status
        );

        $conn->commit();

        sendResponse(true, "Sale updated successfully.", [
            "sale_id" => $saleId,
            "subtotal" => $subtotal,
            "discount" => $discount,
            "tax" => $tax,
            "total" => $total,
            "status" => $status
        ]);
    }

    // ==========================================
    // DELETE: DELETE SALE
    // ==========================================

    if ($method === "DELETE") {

        $input = json_decode(
            file_get_contents("php://input"),
            true
        );

        $saleId = filter_var(
            $input["id"] ?? null,
            FILTER_VALIDATE_INT
        );

        if (!$saleId) {
            sendResponse(false, "Valid sale ID is required.", null, 400);
        }

        $conn->beginTransaction();

        // Verify ownership.
        $stmt = $conn->prepare(
            "SELECT id, status
             FROM sales
             WHERE id = ? AND store_id = ?
             FOR UPDATE"
        );

        $stmt->execute([$saleId, $storeId]);
        $sale = $stmt->fetch();

        if (!$sale) {
            throw new Exception("Sale not found in this store.");
        }

        // Get old sale items.
        $stmt = $conn->prepare(
            "SELECT
                product_id,
                SUM(quantity) AS quantity
             FROM sale_items
             WHERE sale_id = ?
             GROUP BY product_id"
        );

        $stmt->execute([$saleId]);
        $oldItems = $stmt->fetchAll();

        // Restore stock only for completed sales.
        if ($sale["status"] === "Completed") {
            restoreSaleStock(
                $conn,
                $storeId,
                $oldItems
            );
        }

        // Delete sale items first.
        $stmt = $conn->prepare(
            "DELETE FROM sale_items WHERE sale_id = ?"
        );

        $stmt->execute([$saleId]);

        // Delete only this store's sale.
        $stmt = $conn->prepare(
            "DELETE FROM sales
             WHERE id = ? AND store_id = ?"
        );

        $stmt->execute([$saleId, $storeId]);

        if ($stmt->rowCount() !== 1) {
            throw new Exception("Could not delete sale.");
        }

        $conn->commit();

        sendResponse(true, "Sale deleted and stock restored successfully.");
    }

    sendResponse(false, "Method not allowed.", null, 405);

} catch (Throwable $e) {

    if ($conn->inTransaction()) {
        $conn->rollBack();
    }

    error_log("Sales API Error: " . $e->getMessage());

    $message = $e instanceof PDOException
        ? "A database error occurred."
        : $e->getMessage();

    sendResponse(false, $message, null, 400);
}
