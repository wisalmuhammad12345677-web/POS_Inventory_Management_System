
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
    // GET: Fetch employees of logged-in store
    if ($method === "GET") {
        $stmt = $conn->prepare("
            SELECT id, name, email, phone, role, salary, created_at
            FROM employees
            WHERE store_id = :store_id
            ORDER BY id DESC
        ");

        $stmt->execute(["store_id" => $storeId]);

        echo json_encode([
            "success" => true,
            "employees" => $stmt->fetchAll()
        ]);
        exit;
    }

    // Read JSON input
    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Invalid request data."
        ]);
        exit;
    }

    // POST: Add employee
    if ($method === "POST") {
        $name = trim($data["name"] ?? "");
        $email = trim($data["email"] ?? "");
        $phone = trim($data["phone"] ?? "");
        $role = trim($data["role"] ?? "");
        $salary = $data["salary"] ?? 0;

        if ($name === "" || $role === "") {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Name and role are required."
            ]);
            exit;
        }

        if (!is_numeric($salary) || $salary < 0) {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Please enter a valid salary."
            ]);
            exit;
        }

        if ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Please enter a valid email."
            ]);
            exit;
        }

        $stmt = $conn->prepare("
            INSERT INTO employees
            (store_id, name, email, phone, role, salary)
            VALUES
            (:store_id, :name, :email, :phone, :role, :salary)
        ");

        $stmt->execute([
            "store_id" => $storeId,
            "name" => $name,
            "email" => $email !== "" ? $email : null,
            "phone" => $phone !== "" ? $phone : null,
            "role" => $role,
            "salary" => $salary
        ]);

        echo json_encode([
            "success" => true,
            "message" => "Employee added successfully.",
            "id" => $conn->lastInsertId()
        ]);
        exit;
    }

    // PUT: Update employee
    if ($method === "PUT") {
        $id = (int) ($data["id"] ?? 0);
        $name = trim($data["name"] ?? "");
        $email = trim($data["email"] ?? "");
        $phone = trim($data["phone"] ?? "");
        $role = trim($data["role"] ?? "");
        $salary = $data["salary"] ?? 0;

        if ($id <= 0 || $name === "" || $role === "") {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Valid employee ID, name and role are required."
            ]);
            exit;
        }

        if (!is_numeric($salary) || $salary < 0) {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Please enter a valid salary."
            ]);
            exit;
        }

        if ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Please enter a valid email."
            ]);
            exit;
        }

        $check = $conn->prepare("
            SELECT id FROM employees
            WHERE id = :id AND store_id = :store_id
        ");
        $check->execute([
            "id" => $id,
            "store_id" => $storeId
        ]);

        if (!$check->fetch()) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "Employee not found."
            ]);
            exit;
        }

        $stmt = $conn->prepare("
            UPDATE employees
            SET name = :name,
                email = :email,
                phone = :phone,
                role = :role,
                salary = :salary
            WHERE id = :id AND store_id = :store_id
        ");

        $stmt->execute([
            "name" => $name,
            "email" => $email !== "" ? $email : null,
            "phone" => $phone !== "" ? $phone : null,
            "role" => $role,
            "salary" => $salary,
            "id" => $id,
            "store_id" => $storeId
        ]);

        echo json_encode([
            "success" => true,
            "message" => "Employee updated successfully."
        ]);
        exit;
    }

    // DELETE: Delete employee
    if ($method === "DELETE") {
        $id = (int) ($data["id"] ?? 0);

        if ($id <= 0) {
            http_response_code(422);
            echo json_encode([
                "success" => false,
                "message" => "Valid employee ID is required."
            ]);
            exit;
        }

        $stmt = $conn->prepare("
            DELETE FROM employees
            WHERE id = :id AND store_id = :store_id
        ");

        $stmt->execute([
            "id" => $id,
            "store_id" => $storeId
        ]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "Employee not found."
            ]);
            exit;
        }

        echo json_encode([
            "success" => true,
            "message" => "Employee deleted successfully."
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
