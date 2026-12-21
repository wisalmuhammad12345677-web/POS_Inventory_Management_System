
<?php

if (session_status() === PHP_SESSION_NONE) {
    ini_set("session.use_strict_mode", "1");
    ini_set("session.use_only_cookies", "1");
    ini_set("session.use_trans_sid", "0");
    session_set_cookie_params(["httponly" => true, "samesite" => "Lax", "secure" => !empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off", "path" => "/"]);
    session_start();
}

/**
 * Check whether an Admin is logged in.
 */
function requireAdmin(): void
{
    if (
        !isset($_SESSION['admin_id']) ||
        !isset($_SESSION['store_id'])
    ) {
        http_response_code(401);

        echo json_encode([
            "success" => false,
            "message" => "Unauthorized. Please login first."
        ]);

        exit;
    }
}

/**
 * Get the logged-in Admin's store ID.
 */
function getStoreId(): int
{
    requireAdmin();

    return (int) $_SESSION['store_id'];
}

/**
 * Get the logged-in Admin's information.
 */
function getAdmin(): array
{
    requireAdmin();

    return [
        "admin_id" => (int) $_SESSION['admin_id'],
        "store_id" => (int) $_SESSION['store_id'],
        "name" => $_SESSION['admin_name'] ?? "",
        "email" => $_SESSION['admin_email'] ?? ""
    ];
}
