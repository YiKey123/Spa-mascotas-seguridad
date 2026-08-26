<?php
/**
 * Pet Spa - Punto de entrada principal
 * Sirve la aplicación como un sistema web tradicional
 * XAMPP/Apache en Windows
 */

// Configurar reporte de errores
error_reporting(E_ALL);
ini_set('display_errors', 0); // No mostrar errores directamente
ini_set('log_errors', 1);

// Obtener la ruta solicitada
$request_uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$base_path = '/pet-spa';

// Eliminar el prefijo /pet-spa/ para procesar la ruta
if (strpos($request_uri, $base_path) === 0) {
    $route = substr($request_uri, strlen($base_path));
} else {
    $route = $request_uri;
}

if (empty($route) || $route === '/') {
    $route = '/';
}

// ==================== RUTAS DE API ====================
// Si es una petición a /api, redirige al backend
if (strpos($route, '/api') === 0) {
    define('IS_API', true);
    
    // Modificar $_SERVER para que el backend crea que está en /api/
    $_SERVER['REQUEST_URI'] = str_replace($base_path, '', $_SERVER['REQUEST_URI']);
    
    // Incluir el API endpoint
    if (file_exists(__DIR__ . '/api/index.php')) {
        include __DIR__ . '/api/index.php';
    } else {
        http_response_code(404);
        echo json_encode(['error' => 'API not found']);
    }
    exit;
}

// ==================== ARCHIVOS ESTÁTICOS ====================
// Si es un archivo estático, sirve directamente desde /assets/
if (preg_match('/\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot)$/i', $route)) {
    $file_path = __DIR__ . '/assets' . $route;
    
    if (file_exists($file_path) && is_file($file_path)) {
        // Determinar content-type
        $mime_types = [
            'css'   => 'text/css; charset=utf-8',
            'js'    => 'application/javascript; charset=utf-8',
            'png'   => 'image/png',
            'jpg'   => 'image/jpeg',
            'jpeg'  => 'image/jpeg',
            'gif'   => 'image/gif',
            'svg'   => 'image/svg+xml',
            'ico'   => 'image/x-icon',
            'woff'  => 'font/woff',
            'woff2' => 'font/woff2',
            'ttf'   => 'font/ttf',
            'eot'   => 'application/vnd.ms-fontobject'
        ];
        
        $ext = pathinfo($file_path, PATHINFO_EXTENSION);
        $content_type = $mime_types[$ext] ?? 'application/octet-stream';
        
        header("Content-Type: {$content_type}");
        header("Cache-Control: public, max-age=31536000");
        readfile($file_path);
        exit;
    }
    
    // Si no existe el archivo estático, retorna 404
    http_response_code(404);
    exit;
}

// ==================== PÁGINAS HTML ====================
// Por defecto, sirve la aplicación principal
header("Content-Type: text/html; charset=utf-8");

$html_file = __DIR__ . '/views/index.html';
if (file_exists($html_file)) {
    include $html_file;
} else {
    http_response_code(500);
    echo "<!DOCTYPE html><html><body><h1>Error: Archivo principal no encontrado</h1></body></html>";
}
?>
