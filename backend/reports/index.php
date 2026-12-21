<?php
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") { http_response_code(204); exit; }

require_once __DIR__ . "/../config/db.php";
require_once __DIR__ . "/../middleware/auth.php";

try {
    $storeId = getStoreId();
    $period = $_GET["period"] ?? "weekly";
    if (!in_array($period, ["weekly", "monthly", "yearly"], true)) {
        http_response_code(422);
        echo json_encode(["success" => false, "message" => "Invalid report period."]);
        exit;
    }

    if ($period === "weekly") {
        $start = date("Y-m-d", strtotime("-6 days"));
        $groupFormat = "%Y-%m-%d";
        $bucketCount = 7;
        $bucketMode = "day";
    } elseif ($period === "monthly") {
        $start = date("Y-m-01");
        $groupFormat = "%Y-%m-%d";
        $bucketCount = (int) date("j");
        $bucketMode = "day";
    } else {
        $start = date("Y-01-01");
        $groupFormat = "%Y-%m";
        $bucketCount = (int) date("n");
        $bucketMode = "month";
    }
    $end = date("Y-m-d");

    $totals = $conn->prepare("SELECT COUNT(*) AS total_sales, COALESCE(SUM(total_amount), 0) AS revenue FROM sales WHERE store_id = ? AND status = 'Completed' AND DATE(sale_date) BETWEEN ? AND ?");
    $totals->execute([$storeId, $start, $end]);
    $salesTotals = $totals->fetch();

    $purchases = $conn->prepare("SELECT COALESCE(SUM(total_amount), 0) FROM purchases WHERE store_id = ? AND status = 'Received' AND purchase_date BETWEEN ? AND ?");
    $purchases->execute([$storeId, $start, $end]);

    $units = $conn->prepare("SELECT COALESCE(SUM(si.quantity), 0) FROM sale_items si INNER JOIN sales s ON s.id = si.sale_id WHERE s.store_id = ? AND s.status = 'Completed' AND DATE(s.sale_date) BETWEEN ? AND ?");
    $units->execute([$storeId, $start, $end]);

    $chartStmt = $conn->prepare("SELECT DATE_FORMAT(sale_date, ?) AS bucket, COALESCE(SUM(total_amount), 0) AS sales FROM sales WHERE store_id = ? AND status = 'Completed' AND DATE(sale_date) BETWEEN ? AND ? GROUP BY bucket ORDER BY bucket");
    $chartStmt->execute([$groupFormat, $storeId, $start, $end]);
    $chartRows = $chartStmt->fetchAll();
    $chartMap = [];
    foreach ($chartRows as $row) $chartMap[$row["bucket"]] = (float) $row["sales"];

    $chart = [];
    for ($i = 0; $i < $bucketCount; $i++) {
        $stamp = $bucketMode === "month"
            ? date("Y-m", strtotime($start . " +$i months"))
            : date("Y-m-d", strtotime($start . " +$i days"));
        $label = $bucketMode === "month" ? date("M", strtotime($stamp . "-01")) : date("D", strtotime($stamp));
        $chart[] = ["day" => $label, "date" => $stamp, "sales" => $chartMap[$stamp] ?? 0];
    }

    $paymentStmt = $conn->prepare("SELECT payment_method AS name, COUNT(*) AS transactions FROM sales WHERE store_id = ? AND status = 'Completed' AND DATE(sale_date) BETWEEN ? AND ? GROUP BY payment_method ORDER BY payment_method");
    $paymentStmt->execute([$storeId, $start, $end]);
    $paymentRows = $paymentStmt->fetchAll();
    $paymentTotal = array_sum(array_map(fn($row) => (int) $row["transactions"], $paymentRows));
    $paymentMethods = array_map(function ($row) use ($paymentTotal) {
        $count = (int) $row["transactions"];
        return ["name" => $row["name"] ?: "Other", "value" => $paymentTotal ? (int) round($count * 100 / $paymentTotal) : 0];
    }, $paymentRows);

    echo json_encode(["success" => true, "period" => $period, "from" => $start, "to" => $end, "summary" => ["revenue" => (float) $salesTotals["revenue"], "sales" => (int) $salesTotals["total_sales"], "purchases" => (float) $purchases->fetchColumn(), "products_sold" => (int) $units->fetchColumn()], "sales_chart" => $chart, "payment_methods" => $paymentMethods]);
} catch (Throwable $e) {
    error_log("Reports API Error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Failed to load reports."]);
}
