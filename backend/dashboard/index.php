
<?php

header("Content-Type: application/json; charset=UTF-8");
// Same-origin requests via Vite proxy or hosted frontend.
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

require_once __DIR__ . "/../config/db.php";
require_once __DIR__ . "/../middleware/auth.php";

function dashboardResponse(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

try {
    $storeId = getStoreId();

    if ($_SERVER["REQUEST_METHOD"] !== "GET") {
        dashboardResponse(405, [
            "success" => false,
            "message" => "Method not allowed."
        ]);
    }

    // 1. Get Store's Low Stock Alert Setting
    $settingStmt = $conn->prepare("
        SELECT setting_value
        FROM settings
        WHERE store_id = :store_id
        AND setting_key = 'low_stock'
        LIMIT 1
    ");

    $settingStmt->execute(["store_id" => $storeId]);

    $lowStockThreshold = $settingStmt->fetchColumn();

    if ($lowStockThreshold === false || !is_numeric($lowStockThreshold)) {
        $lowStockThreshold = 10;
    }

    $lowStockThreshold = max(0, (int) $lowStockThreshold);

    // 2. Total Revenue and Completed Sales
    $statsStmt = $conn->prepare("
        SELECT
            COALESCE(SUM(total_amount), 0) AS total_revenue,
            COUNT(*) AS total_sales
        FROM sales
        WHERE store_id = :store_id
        AND status = 'Completed'
    ");

    $statsStmt->execute(["store_id" => $storeId]);
    $salesStats = $statsStmt->fetch();

    // 3. Total Products
    $productStmt = $conn->prepare("
        SELECT COUNT(*)
        FROM products
        WHERE store_id = :store_id
    ");

    $productStmt->execute(["store_id" => $storeId]);
    $totalProducts = (int) $productStmt->fetchColumn();

    // 4. Low Stock Products Using Store Settings
    $lowStockStmt = $conn->prepare("
        SELECT
            id,
            name,
            stock,
            :threshold AS low_stock_limit
        FROM products
        WHERE store_id = :store_id
        AND stock <= :stock_threshold
        ORDER BY stock ASC
    ");

    $lowStockStmt->execute([
        "threshold" => $lowStockThreshold,
        "store_id" => $storeId,
        "stock_threshold" => $lowStockThreshold
    ]);

    $lowStock = $lowStockStmt->fetchAll();

    foreach ($lowStock as &$product) {
        $product["id"] = (int) $product["id"];
        $product["stock"] = (int) $product["stock"];
        $product["low_stock_limit"] = (int) $product["low_stock_limit"];
    }

    unset($product);

    // 5. Weekly Sales - Last 7 Days
    $weeklyStmt = $conn->prepare("
        SELECT
            DATE(sale_date) AS sale_day,
            COALESCE(SUM(total_amount), 0) AS daily_sales
        FROM sales
        WHERE store_id = :store_id
        AND status = 'Completed'
        AND DATE(sale_date) >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
        AND DATE(sale_date) <= CURDATE()
        GROUP BY DATE(sale_date)
        ORDER BY sale_day ASC
    ");

    $weeklyStmt->execute(["store_id" => $storeId]);
    $weeklyRows = $weeklyStmt->fetchAll();

    $weeklyMap = [];

    foreach ($weeklyRows as $row) {
        $weeklyMap[$row["sale_day"]] = (float) $row["daily_sales"];
    }

    $salesChart = [];

    for ($i = 6; $i >= 0; $i--) {
        $date = date("Y-m-d", strtotime("-$i days"));

        $salesChart[] = [
            "day" => date("D", strtotime($date)),
            "date" => $date,
            "sales" => $weeklyMap[$date] ?? 0
        ];
    }

    // 6. Recent Transactions
    $recentStmt = $conn->prepare("
        SELECT
            s.id,
            COALESCE(c.name, 'Walk-in Customer') AS customer,
            DATE(s.sale_date) AS date,
            s.total_amount AS amount,
            s.status
        FROM sales s
        LEFT JOIN customers c
            ON c.id = s.customer_id
            AND c.store_id = s.store_id
        WHERE s.store_id = :store_id
        ORDER BY s.id DESC
        LIMIT 5
    ");

    $recentStmt->execute(["store_id" => $storeId]);
    $transactions = $recentStmt->fetchAll();

    foreach ($transactions as &$transaction) {
        $transaction["id"] = (int) $transaction["id"];
        $transaction["amount"] = (float) $transaction["amount"];
    }

    unset($transaction);

    // 7. Send Dashboard Information
    dashboardResponse(200, [
        "success" => true,
        "message" => "Dashboard data loaded successfully.",

        "stats" => [
            "total_revenue" => (float) $salesStats["total_revenue"],
            "total_sales" => (int) $salesStats["total_sales"],
            "total_products" => $totalProducts,
            "low_stock_items" => count($lowStock)
        ],

        "low_stock_threshold" => $lowStockThreshold,
        "sales_chart" => $salesChart,
        "transactions" => $transactions,
        "low_stock" => $lowStock
    ]);

} catch (Throwable $e) {
    error_log("Dashboard API Error: " . $e->getMessage());

    dashboardResponse(500, [
        "success" => false,
        "message" => "Failed to load dashboard data."
    ]);
}
