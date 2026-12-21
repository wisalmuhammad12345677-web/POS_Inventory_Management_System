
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

function respond($success, $message, $extra = [], $status = 200)
{
    http_response_code($status);

    echo json_encode(array_merge([
        "success" => $success,
        "message" => $message
    ], $extra));

    exit;
}

function getRequestData()
{
    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        respond(false, "Invalid request data.", [], 400);
    }

    return $data;
}

try {

    // GET: Fetch customers belonging to logged-in store
    if ($method === "GET") {

        $stmt = $conn->prepare("
            SELECT
                id,
                name,
                email,
                phone,
                address,
                created_at
            FROM customers
            WHERE store_id = :store_id
            ORDER BY id DESC
        ");

        $stmt->execute([
            ":store_id" => $storeId
        ]);

        $customers = $stmt->fetchAll();

        respond(true, "Customers fetched successfully.", [
            "customers" => $customers
        ]);
    }

    // POST: Add new customer
    if ($method === "POST") {

        $data = getRequestData();

        $name = trim($data["name"] ?? "");
        $email = trim($data["email"] ?? "");
        $phone = trim($data["phone"] ?? "");
        $address = trim($data["address"] ?? "");

        if ($name === "") {
            respond(false, "Customer name is required.", [], 422);
        }

        if (strlen($name) > 150) {
            respond(false, "Customer name is too long.", [], 422);
        }

        if ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            respond(false, "Invalid email address.", [], 422);
        }

        $stmt = $conn->prepare("
            INSERT INTO customers
                (store_id, name, email, phone, address)
            VALUES
                (:store_id, :name, :email, :phone, :address)
        ");

        $stmt->execute([
            ":store_id" => $storeId,
            ":name" => $name,
            ":email" => $email !== "" ? $email : null,
            ":phone" => $phone,
            ":address" => $address
        ]);

        respond(true, "Customer added successfully.", [
            "id" => (int) $conn->lastInsertId()
        ], 201);
    }

    // PUT: Update customer
    if ($method === "PUT") {

        $data = getRequestData();

        $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);
        $name = trim($data["name"] ?? "");
        $email = trim($data["email"] ?? "");
        $phone = trim($data["phone"] ?? "");
        $address = trim($data["address"] ?? "");

        if (!$id || $id < 1) {
            respond(false, "Valid customer ID is required.", [], 422);
        }

        if ($name === "") {
            respond(false, "Customer name is required.", [], 422);
        }

        if (strlen($name) > 150) {
            respond(false, "Customer name is too long.", [], 422);
        }

        if ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            respond(false, "Invalid email address.", [], 422);
        }

        $stmt = $conn->prepare("
            UPDATE customers
            SET
                name = :name,
                email = :email,
                phone = :phone,
                address = :address
            WHERE id = :id
              AND store_id = :store_id
        ");

        $stmt->execute([
            ":name" => $name,
            ":email" => $email !== "" ? $email : null,
            ":phone" => $phone,
            ":address" => $address,
            ":id" => $id,
            ":store_id" => $storeId
        ]);

        if ($stmt->rowCount() === 0) {
            $check = $conn->prepare("
                SELECT id FROM customers
                WHERE id = :id AND store_id = :store_id
            ");

            $check->execute([
                ":id" => $id,
                ":store_id" => $storeId
            ]);

            if (!$check->fetch()) {
                respond(false, "Customer not found.", [], 404);
            }
        }

        respond(true, "Customer updated successfully.");
    }

    // DELETE: Delete only this store's customer
    if ($method === "DELETE") {

        $data = getRequestData();

        $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);

        if (!$id || $id < 1) {
            respond(false, "Valid customer ID is required.", [], 422);
        }

        $stmt = $conn->prepare("
            DELETE FROM customers
            WHERE id = :id
              AND store_id = :store_id
        ");

        $stmt->execute([
            ":id" => $id,
            ":store_id" => $storeId
        ]);

        if ($stmt->rowCount() === 0) {
            respond(false, "Customer not found.", [], 404);
        }

        respond(true, "Customer deleted successfully.");
    }

    respond(false, "Method not allowed.", [], 405);

} catch (PDOException $e) {

    error_log("Customers API Error: " . $e->getMessage());

    respond(false, "Database operation failed.", [], 500);

} catch (Throwable $e) {

    error_log("Customers API Error: " . $e->getMessage());

    respond(false, "Something went wrong.", [], 500);
}
