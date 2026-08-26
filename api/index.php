<?php
/**
 * Pet Spa - Punto de entrada de la API
 * Backend Profesional con PHP puro
 */

// Configuraciones iniciales
header('Content-Type: application/json; charset=utf-8');

// Cargar variables de entorno
require_once dirname(dirname(__FILE__)) . '/config/env.php';

// CORS Headers
$allowed_origins = [
    getenv('FRONTEND_URL') ?: 'http://localhost/pet-spa',
    'http://localhost/pet-spa',
    'http://localhost:3000',
    'http://localhost:8000'
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowed_origins)) {
    header("Access-Control-Allow-Origin: $origin");
}

header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Max-Age: 86400');

// Pre-flight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Seguridad headers
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-XSS-Protection: 1; mode=block');
header('Strict-Transport-Security: max-age=31536000; includeSubDomains');

try {
    // Cargar configuraciones
    require_once dirname(dirname(__FILE__)) . '/config/database.php';
    require_once dirname(dirname(__FILE__)) . '/config/app.php';
    
    // Cargar utilidades y helpers
    require_once dirname(dirname(__FILE__)) . '/src/Utils/Helper.php';
    require_once dirname(dirname(__FILE__)) . '/src/Utils/JWT.php';
    require_once dirname(dirname(__FILE__)) . '/src/Utils/Response.php';
    require_once dirname(dirname(__FILE__)) . '/src/Utils/Logger.php';
    require_once dirname(dirname(__FILE__)) . '/src/Utils/Validator.php';
    
    // Cargar middleware
    require_once dirname(dirname(__FILE__)) . '/src/Middleware/AuthMiddleware.php';
    require_once dirname(dirname(__FILE__)) . '/src/Middleware/RoleMiddleware.php';
    require_once dirname(dirname(__FILE__)) . '/src/Middleware/ValidationMiddleware.php';
    
    // Cargar guards
    require_once dirname(dirname(__FILE__)) . '/src/Guards/AuthGuard.php';
    require_once dirname(dirname(__FILE__)) . '/src/Guards/RoleGuard.php';
    
    // Cargar rutas
    require_once dirname(dirname(__FILE__)) . '/routes/api.php';
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error interno del servidor',
        'error' => getenv('APP_DEBUG') ? $e->getMessage() : null
    ]);
    exit();
}
