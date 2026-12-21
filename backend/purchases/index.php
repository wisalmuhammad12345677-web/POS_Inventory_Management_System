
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
$method = $_SERVER["REQUEST_METHOD"];

function sendResponse(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function validatePurchase(PDO $conn, int $storeId, array $data): array
{
    $supplierId = (int) ($data["supplier_id"] ?? 0);
    $productId = (int) ($data["product_id"] ?? 0);
    $quantity = filter_var($data["quantity"] ?? null, FILTER_VALIDATE_INT);
    $unitCost = $data["unit_cost"] ?? null;
    $date = $data["purchase_date"] ?? "";
    $status = $data["status"] ?? "Pending";

    if (
        $supplierId <= 0 ||
        $productId <= 0 ||
        $quantity === false ||
        $quantity <= 0 ||
        !is_numeric($unitCost) ||
        $unitCost < 0 ||
        !in_array($status, ["Pending", "Received"], true)
    ) {
        sendResponse(422, [
            "success" => false,
            "message" => "Please provide valid purchase details."
        ]);
    }

    $dateObject = DateTime::createFromFormat("!Y-m-d", $date);

    if (!$dateObject || $dateObject->format("Y-m-d") !== $date) {
        sendResponse(422, [
            "success" => false,
            "message" => "Please provide a valid purchase date."
        ]);
    }

    $supplierCheck = $conn->prepare("
        SELECT id FROM suppliers
        WHERE id = :id AND store_id = :store_id
    ");

    $supplierCheck->execute([
        "id" => $supplierId,
        "store_id" => $storeId
    ]);

    if (!$supplierCheck->fetch()) {
        sendResponse(422, [
            "success" => false,
            "message" => "Supplier not found in your store."
        ]);
    }

    $productCheck = $conn->prepare("
        SELECT id FROM products
        WHERE id = :id AND store_id = :store_id
    ");

    $productCheck->execute([
        "id" => $productId,
        "store_id" => $storeId
    ]);

    if (!$productCheck->fetch()) {
        sendResponse(422, [
            "success" => false,
            "message" => "Product not found in your store."
        ]);
    }

    return [
        "supplier_id" => $supplierId,
        "product_id" => $productId,
        "quantity" => $quantity,
        "unit_cost" => round((float) $unitCost, 2),
        "total_amount" => round($quantity * (float) $unitCost, 2),
        "purchase_date" => $date,
        "status" => $status
    ];
}

try {

    // GET: Fetch purchases belonging to logged-in store
    if ($method === "GET") {
        $stmt = $conn->prepare("
            SELECT
                p.id,
                p.supplier_id,
                s.name AS supplier,
                p.total_amount,
                p.status,
                p.purchase_date,
                pi.product_id,
                pr.name AS product,
                pi.quantity,
                pi.unit_cost,
                pi.subtotal
            FROM purchases p
            LEFT JOIN suppliers s
                ON s.id = p.supplier_id
                AND s.store_id = p.store_id
            LEFT JOIN purchase_items pi
                ON pi.purchase_id = p.id
            LEFT JOIN products pr
                ON pr.id = pi.product_id
                AND pr.store_id = p.store_id
            WHERE p.store_id = :store_id
            ORDER BY p.id DESC
        ");

        $stmt->execute(["store_id" => $storeId]);

        $rows = $stmt->fetchAll();

        $purchases = [];

        foreach ($rows as $row) {
            $purchases[] = [
                "id" => (int) $row["id"],
                "supplier_id" => (int) $row["supplier_id"],
                "supplier" => $row["supplier"],
                "product_id" => (int) $row["product_id"],
                "product" => $row["product"],
                "quantity" => (int) $row["quantity"],
                "cost" => (float) $row["unit_cost"],
                "date" => $row["purchase_date"],
                "status" => $row["status"],
                "total_amount" => (float) $row["total_amount"]
            ];
        }

        sendResponse(200, [
            "success" => true,
            "purchases" => $purchases
        ]);
    }

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        sendResponse(400, [
            "success" => false,
            "message" => "Invalid request data."
        ]);
    }

    // POST: Add purchase
    if ($method === "POST") {
        $purchase = validatePurchase($conn, $storeId, $data);

        $conn->beginTransaction();

        try {
            $stmt = $conn->prepare("
                INSERT INTO purchases
                (store_id, supplier_id, total_amount, status, purchase_date)
                VALUES
                (:store_id, :supplier_id, :total_amount, :status, :purchase_date)
            ");

            $stmt->execute([
                "store_id" => $storeId,
                "supplier_id" => $purchase["supplier_id"],
                "total_amount" => $purchase["total_amount"],
                "status" => $purchase["status"],
                "purchase_date" => $purchase["purchase_date"]
            ]);

            $purchaseId = (int) $conn->lastInsertId();

            $item = $conn->prepare("
                INSERT INTO purchase_items
                (purchase_id, product_id, quantity, unit_cost, subtotal)
                VALUES
                (:purchase_id, :product_id, :quantity, :unit_cost, :subtotal)
            ");

            $item->execute([
                "purchase_id" => $purchaseId,
                "product_id" => $purchase["product_id"],
                "quantity" => $purchase["quantity"],
                "unit_cost" => $purchase["unit_cost"],
                "subtotal" => $purchase["total_amount"]
            ]);

            if ($purchase["status"] === "Received") {
                $stock = $conn->prepare("
                    UPDATE products
                    SET stock = stock + :quantity
                    WHERE id = :product_id
                    AND store_id = :store_id
                ");

                $stock->execute([
                    "quantity" => $purchase["quantity"],
                    "product_id" => $purchase["product_id"],
                    "store_id" => $storeId
                ]);

                if ($stock->rowCount() !== 1) {
                    throw new RuntimeException("Could not update product stock.");
                }
            }

            $conn->commit();

            sendResponse(201, [
                "success" => true,
                "message" => "Purchase added successfully.",
                "id" => $purchaseId
            ]);

        } catch (Throwable $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            throw $e;
        }
    }

    // PUT: Update purchase
    if ($method === "PUT") {
        $id = (int) ($data["id"] ?? 0);

        if ($id <= 0) {
            sendResponse(422, [
                "success" => false,
                "message" => "Valid purchase ID is required."
            ]);
        }

        $purchase = validatePurchase($conn, $storeId, $data);

        $conn->beginTransaction();

        try {
            $oldStmt = $conn->prepare("
                SELECT
                    p.id,
                    p.status,
                    pi.product_id,
                    pi.quantity
                FROM purchases p
                INNER JOIN purchase_items pi
                    ON pi.purchase_id = p.id
                WHERE p.id = :id
                AND p.store_id = :store_id
                FOR UPDATE
            ");

            $oldStmt->execute([
                "id" => $id,
                "store_id" => $storeId
            ]);

            $old = $oldStmt->fetch();

            if (!$old) {
                $conn->rollBack();
                sendResponse(404, [
                    "success" => false,
                    "message" => "Purchase not found."
                ]);
            }
// Reverse old received stock before applying new status
if ($old["status"] === "Received") {
    $oldQuantity = (int) $old["quantity"];

    $reverse = $conn->prepare("
        UPDATE products
        SET stock = stock - :quantity
        WHERE id = :product_id
        AND store_id = :store_id
        AND stock >= :required_stock
    ");

    $reverse->execute([
        "quantity" => $oldQuantity,
        "product_id" => (int) $old["product_id"],
        "store_id" => $storeId,
        "required_stock" => $oldQuantity
    ]);

    if ($reverse->rowCount() !== 1) {
        throw new RuntimeException(
            "Cannot edit this received purchase because some of its stock may already have been sold or used."
        );
    }
}
            $update = $conn->prepare("
                UPDATE purchases
                SET supplier_id = :supplier_id,
                    total_amount = :total_amount,
                    status = :status,
                    purchase_date = :purchase_date
                WHERE id = :id AND store_id = :store_id
            ");

            $update->execute([
                "supplier_id" => $purchase["supplier_id"],
                "total_amount" => $purchase["total_amount"],
                "status" => $purchase["status"],
                "purchase_date" => $purchase["purchase_date"],
                "id" => $id,
                "store_id" => $storeId
            ]);

            $updateItem = $conn->prepare("
                UPDATE purchase_items
                SET product_id = :product_id,
                    quantity = :quantity,
                    unit_cost = :unit_cost,
                    subtotal = :subtotal
                WHERE purchase_id = :purchase_id
            ");

            $updateItem->execute([
                "product_id" => $purchase["product_id"],
                "quantity" => $purchase["quantity"],
                "unit_cost" => $purchase["unit_cost"],
                "subtotal" => $purchase["total_amount"],
                "purchase_id" => $id
            ]);

            // Apply new received stock
            if ($purchase["status"] === "Received") {
                $stock = $conn->prepare("
                    UPDATE products
                    SET stock = stock + :quantity
                    WHERE id = :product_id
                    AND store_id = :store_id
                ");

                $stock->execute([
                    "quantity" => $purchase["quantity"],
                    "product_id" => $purchase["product_id"],
                    "store_id" => $storeId
                ]);

                if ($stock->rowCount() !== 1) {
                    throw new RuntimeException("Could not update new product stock.");
                }
            }

            $conn->commit();

            sendResponse(200, [
                "success" => true,
                "message" => "Purchase updated successfully."
            ]);

        } catch (Throwable $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            throw $e;
        }
    }

    // DELETE: Delete purchase
    if ($method === "DELETE") {
        $id = (int) ($data["id"] ?? 0);

        if ($id <= 0) {
            sendResponse(422, [
                "success" => false,
                "message" => "Valid purchase ID is required."
            ]);
        }

        $conn->beginTransaction();

        try {
            $stmt = $conn->prepare("
                SELECT
                    p.id,
                    p.status,
                    pi.product_id,
                    pi.quantity
                FROM purchases p
                INNER JOIN purchase_items pi
                    ON pi.purchase_id = p.id
                WHERE p.id = :id
                AND p.store_id = :store_id
                FOR UPDATE
            ");

            $stmt->execute([
                "id" => $id,
                "store_id" => $storeId
            ]);

            $old = $stmt->fetch();

            if (!$old) {
                $conn->rollBack();
                sendResponse(404, [
                    "success" => false,
                    "message" => "Purchase not found."
                ]);
            }

            // Remove received quantity from stock
            if ($old["status"] === "Received") {
                $stock = $conn->prepare("
                    UPDATE products
                    SET stock = stock - :quantity
                    WHERE id = :product_id
                    AND store_id = :store_id
                    AND stock >= :required_stock
                ");

                $stock->execute([
                    "quantity" => (int) $old["quantity"],
                    "product_id" => (int) $old["product_id"],
                    "store_id" => $storeId,
                    "required_stock" => (int) $old["quantity"]
                ]);

                if ($stock->rowCount() !== 1) {
                    throw new RuntimeException(
                        "Cannot delete this received purchase because some of its stock may already have been sold or used."
                    );
                }
            }

            $deleteItems = $conn->prepare("
                DELETE FROM purchase_items
                WHERE purchase_id = :purchase_id
            ");
            $deleteItems->execute(["purchase_id" => $id]);

            $deletePurchase = $conn->prepare("
                DELETE FROM purchases
                WHERE id = :id AND store_id = :store_id
            ");

            $deletePurchase->execute([
                "id" => $id,
                "store_id" => $storeId
            ]);

            $conn->commit();

            sendResponse(200, [
                "success" => true,
                "message" => "Purchase deleted successfully."
            ]);

        } catch (Throwable $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            throw $e;
        }
    }

    sendResponse(405, [
        "success" => false,
        "message" => "Method not allowed."
    ]);

} catch (Throwable $e) {
    error_log("Purchases API Error: " . $e->getMessage());

    sendResponse(500, [
        "success" => false,
        "message" => $e instanceof RuntimeException
            ? $e->getMessage()
            : "Purchase operation failed."
    ]);
}
?>
