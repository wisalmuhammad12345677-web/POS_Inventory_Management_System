
<?php

header("Content-Type: application/json; charset=UTF-8");
// Same-origin requests via Vite proxy or hosted frontend.
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

require_once __DIR__ . "/../config/db.php";
require_once __DIR__ . "/../middleware/auth.php";

try {

    // Get authenticated store ID
    $storeId = getStoreId();
    $method = $_SERVER["REQUEST_METHOD"];

    // GET: Retrieve categories for current store
    if ($method === "GET") {

        $sql = "
            SELECT
                c.id,
                c.name,
                c.description,
                c.created_at,
                COUNT(p.id) AS products
            FROM categories c
            LEFT JOIN products p
                ON p.category_id = c.id
                AND p.store_id = c.store_id
            WHERE c.store_id = :store_id
            GROUP BY
                c.id,
                c.name,
                c.description,
                c.created_at
            ORDER BY c.id DESC
        ";

        $stmt = $conn->prepare($sql);
        $stmt->execute([":store_id" => $storeId]);

        echo json_encode([
            "success" => true,
            "categories" => $stmt->fetchAll()
        ]);

        exit;
    }

    // Read JSON for POST, PUT and DELETE
    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Invalid JSON data"
        ]);
        exit;
    }

    // POST: Add category
    if ($method === "POST") {

        $name = trim($data["name"] ?? "");
        $description = trim($data["description"] ?? "");

        if ($name === "" || strlen($name) > 100) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "Category name is required and must be under 100 characters"
            ]);
            exit;
        }

        $stmt = $conn->prepare("
            INSERT INTO categories (store_id, name, description)
            VALUES (:store_id, :name, :description)
        ");

        $stmt->execute([
            ":store_id" => $storeId,
            ":name" => $name,
            ":description" => $description
        ]);

        http_response_code(201);

        echo json_encode([
            "success" => true,
            "message" => "Category added successfully",
            "category_id" => $conn->lastInsertId()
        ]);

        exit;
    }

    // PUT: Update category
    if ($method === "PUT") {

        $id = filter_var(
            $data["id"] ?? null,
            FILTER_VALIDATE_INT
        );

        $name = trim($data["name"] ?? "");
        $description = trim($data["description"] ?? "");

        if (!$id || $id <= 0 || $name === "" || strlen($name) > 100) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "Valid category ID and name are required"
            ]);
            exit;
        }

        $stmt = $conn->prepare("
            UPDATE categories
            SET name = :name,
                description = :description
            WHERE id = :id
              AND store_id = :store_id
        ");

        $stmt->execute([
            ":name" => $name,
            ":description" => $description,
            ":id" => $id,
            ":store_id" => $storeId
        ]);

        if ($stmt->rowCount() === 0) {
            $check = $conn->prepare("
                SELECT id, name, description
                FROM categories
                WHERE id = ? AND store_id = ?
            ");

            $check->execute([$id, $storeId]);
            $existing = $check->fetch();

            if (!$existing) {
                http_response_code(404);
                echo json_encode([
                    "success" => false,
                    "message" => "Category not found in your store"
                ]);
                exit;
            }

            if (
                $existing["name"] !== $name ||
                ($existing["description"] ?? "") !== $description
            ) {
                http_response_code(500);
                echo json_encode([
                    "success" => false,
                    "message" => "Category update failed"
                ]);
                exit;
            }
        }

        echo json_encode([
            "success" => true,
            "message" => "Category updated successfully"
        ]);

        exit;
    }

    // DELETE: Delete category
    if ($method === "DELETE") {

        $id = filter_var(
            $data["id"] ?? null,
            FILTER_VALIDATE_INT
        );

        if (!$id || $id <= 0) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "Valid category ID is required"
            ]);
            exit;
        }

        // Check category ownership
        $check = $conn->prepare("
            SELECT id
            FROM categories
            WHERE id = ? AND store_id = ?
        ");

        $check->execute([$id, $storeId]);

        if (!$check->fetch()) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "Category not found in your store"
            ]);
            exit;
        }

        // Prevent deletion when products use this category
        $productCheck = $conn->prepare("
            SELECT COUNT(*)
            FROM products
            WHERE category_id = ? AND store_id = ?
        ");

        $productCheck->execute([$id, $storeId]);

        if ((int) $productCheck->fetchColumn() > 0) {
            http_response_code(409);
            echo json_encode([
                "success" => false,
                "message" => "Cannot delete category because products are assigned to it"
            ]);
            exit;
        }

        $stmt = $conn->prepare("
            DELETE FROM categories
            WHERE id = ? AND store_id = ?
        ");

        $stmt->execute([$id, $storeId]);

        echo json_encode([
            "success" => true,
            "message" => "Category deleted successfully"
        ]);

        exit;
    }

    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Method not allowed"
    ]);

} catch (PDOException $e) {

    if ($e->getCode() === "23000") {
        http_response_code(409);

        echo json_encode([
            "success" => false,
            "message" => "This category name already exists in your store"
        ]);
    } else {
        http_response_code(500);

        echo json_encode([
            "success" => false,
            "message" => "Database operation failed"
        ]);
    }

} catch (Throwable $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Authentication or server error"
    ]);
}

?>
