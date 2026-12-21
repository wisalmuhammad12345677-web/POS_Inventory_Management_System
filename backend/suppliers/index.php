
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

try {

    // GET: Fetch suppliers belonging to logged-in store
    if ($method === "GET") {

        $stmt = $conn->prepare("
            SELECT id, name, email, phone, address, created_at
            FROM suppliers
            WHERE store_id = :store_id
            ORDER BY id DESC
        ");

        $stmt->execute([
            ":store_id" => $storeId
        ]);

        echo json_encode([
            "success" => true,
            "suppliers" => $stmt->fetchAll()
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

    // POST: Add supplier
    if ($method === "POST") {

        $name = trim($data["name"] ?? "");
        $email = trim($data["email"] ?? "");
        $phone = trim($data["phone"] ?? "");
        $address = trim($data["address"] ?? "");

        if ($name === "") {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Supplier name is required."
            ]);
            exit;
        }

        if ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Invalid email address."
            ]);
            exit;
        }

        $stmt = $conn->prepare("
            INSERT INTO suppliers
            (store_id, name, email, phone, address)
            VALUES
            (:store_id, :name, :email, :phone, :address)
        ");

        $stmt->execute([
            ":store_id" => $storeId,
            ":name" => $name,
            ":email" => $email ?: null,
            ":phone" => $phone ?: null,
            ":address" => $address ?: null
        ]);

        echo json_encode([
            "success" => true,
            "message" => "Supplier added successfully.",
            "id" => $conn->lastInsertId()
        ]);
        exit;
    }

    // PUT: Update supplier
    if ($method === "PUT") {

        $id = (int) ($data["id"] ?? 0);
        $name = trim($data["name"] ?? "");
        $email = trim($data["email"] ?? "");
        $phone = trim($data["phone"] ?? "");
        $address = trim($data["address"] ?? "");

        if ($id <= 0 || $name === "") {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Valid supplier ID and name are required."
            ]);
            exit;
        }

        if ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Invalid email address."
            ]);
            exit;
        }

        $stmt = $conn->prepare("
            UPDATE suppliers
            SET name = :name,
                email = :email,
                phone = :phone,
                address = :address
            WHERE id = :id
            AND store_id = :store_id
        ");

        $stmt->execute([
            ":name" => $name,
            ":email" => $email ?: null,
            ":phone" => $phone ?: null,
            ":address" => $address ?: null,
            ":id" => $id,
            ":store_id" => $storeId
        ]);

        $check = $conn->prepare("
            SELECT id FROM suppliers
            WHERE id = :id AND store_id = :store_id
        ");

        $check->execute([
            ":id" => $id,
            ":store_id" => $storeId
        ]);

        if (!$check->fetch()) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "Supplier not found."
            ]);
            exit;
        }

        echo json_encode([
            "success" => true,
            "message" => "Supplier updated successfully."
        ]);
        exit;
    }

    // DELETE: Delete supplier
    if ($method === "DELETE") {

        $id = (int) ($data["id"] ?? 0);

        if ($id <= 0) {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Valid supplier ID is required."
            ]);
            exit;
        }

        $stmt = $conn->prepare("
            DELETE FROM suppliers
            WHERE id = :id
            AND store_id = :store_id
        ");

        $stmt->execute([
            ":id" => $id,
            ":store_id" => $storeId
        ]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "Supplier not found."
            ]);
            exit;
        }

        echo json_encode([
            "success" => true,
            "message" => "Supplier deleted successfully."
        ]);
        exit;
    }

    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed."
    ]);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Database operation failed."
    ]);
}
?>
