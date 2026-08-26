<?php
/**
 * Verificador de Instalación - Pet Spa
 * Accede a: http://localhost/pet-spa/check.php
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

$base_path = dirname(__FILE__);

echo "<!DOCTYPE html>
<html lang='es'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Verificador Pet Spa</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px; }
        .container { max-width: 900px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        h1 { color: #2563eb; margin-bottom: 30px; }
        h2 { color: #333; font-size: 16px; margin-top: 20px; margin-bottom: 10px; }
        .check-item { padding: 12px; margin: 8px 0; border-left: 4px solid #ddd; border-radius: 3px; }
        .check-item.ok { border-left-color: #28a745; background: #f0f8f5; color: #155724; }
        .check-item.error { border-left-color: #dc3545; background: #faf5f5; color: #721c24; }
        .check-item.warning { border-left-color: #ffc107; background: #fff8f0; color: #856404; }
        code { background: #f4f4f4; padding: 2px 8px; border-radius: 3px; font-family: monospace; }
        table { width: 100%; border-collapse: collapse; margin: 15px 0; }
        th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background: #f9f9f9; font-weight: bold; }
        .summary { padding: 15px; border-radius: 5px; margin-top: 20px; }
        .summary.success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .summary.error { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
        .icon { margin-right: 5px; }
    </style>
</head>
<body>
    <div class='container'>
        <h1>🔍 Verificador de Instalación - Pet Spa</h1>";

// Array de verificaciones
$checks = [];
$files_to_check = [
    'index.php' => 'Punto de entrada',
    '.htaccess' => 'Reglas Apache',
    '.env' => 'Configuración',
    'schema.sql' => 'Base de datos SQL',
    'check.php' => 'Este verificador',
    'test.html' => 'Página de prueba',
    'views/index.html' => 'Vista principal',
    'assets/js/app.js' => 'JavaScript app',
    'assets/js/api.js' => 'JavaScript API',
    'assets/js/utils.js' => 'JavaScript utils',
    'assets/css/style.css' => 'Hoja de estilos',
    'api/index.php' => 'Entrada API',
    'config/database.php' => 'Config BD',
    'src/Utils/Helper.php' => 'Helper utilities',
];

$directories = [
    'assets' => 'Carpeta assets',
    'config' => 'Configuración',
    'src' => 'Código fuente',
    'routes' => 'Rutas',
    'api' => 'Carpeta API',
    'views' => 'Vistas',
];

// 1. Verificar directorios
echo "<h2>📁 Directorios</h2>";
foreach ($directories as $dir => $label) {
    $path = $base_path . '/' . $dir;
    $exists = is_dir($path);
    $status = $exists ? 'ok' : 'error';
    $icon = $exists ? '✓' : '✗';
    echo "<div class='check-item $status'><span class='icon'>$icon</span> <strong>$label:</strong> $dir " . ($exists ? '(existe)' : '(NO EXISTE)') . "</div>";
    $checks[] = ['name' => $label, 'status' => $status];
}

// 2. Verificar archivos
echo "<h2>📄 Archivos Necesarios</h2>";
foreach ($files_to_check as $file => $label) {
    $path = $base_path . '/' . $file;
    $exists = file_exists($path);
    $status = $exists ? 'ok' : 'error';
    $icon = $exists ? '✓' : '✗';
    echo "<div class='check-item $status'><span class='icon'>$icon</span> <strong>$label:</strong> <code>$file</code> " . ($exists ? '(OK)' : '(FALTA)') . "</div>";
    $checks[] = ['name' => $label, 'status' => $status];
}

// 3. Verificar versión PHP
echo "<h2>🐘 PHP</h2>";
$php_version = PHP_VERSION;
$php_ok = version_compare($php_version, '7.4', '>=');
$status = $php_ok ? 'ok' : 'error';
$icon = $php_ok ? '✓' : '✗';
echo "<div class='check-item $status'><span class='icon'>$icon</span> PHP $php_version " . ($php_ok ? '(Compatible)' : '(Requiere 7.4+)') . "</div>";

// 4. Verificar extensiones
echo "<h2>📦 Extensiones</h2>";
$extensions = ['mysqli' => 'MySQLi', 'json' => 'JSON', 'curl' => 'cURL'];
foreach ($extensions as $ext => $label) {
    $loaded = extension_loaded($ext);
    $status = $loaded ? 'ok' : 'warning';
    $icon = $loaded ? '✓' : '⚠';
    echo "<div class='check-item $status'><span class='icon'>$icon</span> $label: " . ($loaded ? 'Cargada' : 'No disponible') . "</div>";
    $checks[] = ['name' => $label, 'status' => $status];
}

// 5. Verificar conexión a BD
echo "<h2>🗄️ Base de Datos</h2>";
if (extension_loaded('mysqli')) {
    $env_file = $base_path . '/.env';
    if (file_exists($env_file)) {
        $env_lines = file($env_file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        $env_vars = [];
        foreach ($env_lines as $line) {
            if (strpos($line, '=') !== false && strpos($line, '#') !== 0) {
                list($key, $value) = explode('=', $line, 2);
                $env_vars[trim($key)] = trim($value);
            }
        }
        
        $db_host = $env_vars['DB_HOST'] ?? 'localhost';
        $db_user = $env_vars['DB_USERNAME'] ?? 'root';
        $db_pass = $env_vars['DB_PASSWORD'] ?? '';
        $db_name = $env_vars['DB_NAME'] ?? 'spa_mascotas_db';
        
        echo "<p>Intentando conectar a: <code>$db_host:3306/$db_name</code> como <code>$db_user</code></p>";
        
        $conn = @mysqli_connect($db_host, $db_user, $db_pass, $db_name);
        
        if ($conn) {
            echo "<div class='check-item ok'><span class='icon'>✓</span> <strong>Conectado exitosamente</strong> a $db_name</div>";
            $checks[] = ['name' => 'Conexión BD', 'status' => 'ok'];
            mysqli_close($conn);
        } else {
            $error = mysqli_connect_error();
            echo "<div class='check-item error'><span class='icon'>✗</span> <strong>No se puede conectar:</strong> $error</div>";
            $checks[] = ['name' => 'Conexión BD', 'status' => 'error'];
        }
    } else {
        echo "<div class='check-item warning'><span class='icon'>⚠</span> Archivo <code>.env</code> no encontrado. Usando valores por defecto.</div>";
    }
} else {
    echo "<div class='check-item error'><span class='icon'>✗</span> Extensión mysqli no disponible</div>";
}

// 6. Verificar permisos
echo "<h2>🔐 Permisos</h2>";
$writable_dirs = ['logs', 'assets', 'views'];
foreach ($writable_dirs as $dir) {
    $path = $base_path . '/' . $dir;
    if (is_dir($path)) {
        $writable = is_writable($path);
        $status = $writable ? 'ok' : 'warning';
        $icon = $writable ? '✓' : '⚠';
        echo "<div class='check-item $status'><span class='icon'>$icon</span> Carpeta <code>$dir</code>: " . ($writable ? 'Escribible' : 'NO escribible') . "</div>";
    }
}

// Resumen
echo "<h2>📊 Resumen</h2>";
$ok_count = count(array_filter($checks, fn($c) => $c['status'] === 'ok'));
$error_count = count(array_filter($checks, fn($c) => $c['status'] === 'error'));
$warning_count = count(array_filter($checks, fn($c) => $c['status'] === 'warning'));

$total = $ok_count + $error_count + $warning_count;

if ($error_count === 0) {
    echo "<div class='summary success'>";
    echo "<strong>✓ ¡Sistema listo para usar!</strong><br>";
    echo "Verificaciones correctas: <strong>$ok_count/$total</strong><br>";
    echo "Accede a: <strong><code>http://localhost/pet-spa/</code></strong>";
    echo "</div>";
} else {
    echo "<div class='summary error'>";
    echo "<strong>✗ Hay problemas por resolver</strong><br>";
    echo "Correctas: $ok_count | Errores: <strong>$error_count</strong> | Advertencias: $warning_count";
    echo "</div>";
}

// 7. Información útil
echo "<h2>ℹ️ Información Útil</h2>";
echo "<table>";
echo "<tr><th>Propiedad</th><th>Valor</th></tr>";
echo "<tr><td>PHP Version</td><td><code>" . phpversion() . "</code></td></tr>";
echo "<tr><td>Servidor</td><td>" . ($_SERVER['SERVER_SOFTWARE'] ?? 'No disponible') . "</td></tr>";
echo "<tr><td>Ruta del Servidor</td><td><code>" . $_SERVER['DOCUMENT_ROOT'] . "</code></td></tr>";
echo "<tr><td>Ruta del Proyecto</td><td><code>$base_path</code></td></tr>";
echo "<tr><td>URL Actual</td><td><code>" . (isset($_SERVER['REQUEST_SCHEME']) ? $_SERVER['REQUEST_SCHEME'] . '://' : 'http://') . $_SERVER['HTTP_HOST'] . $_SERVER['REQUEST_URI'] . "</code></td></tr>";
echo "</table>";

// 8. Enlaces rápidos
echo "<h2>🔗 Enlaces Rápidos</h2>";
echo "<div>";
echo "<p><a href='http://localhost/pet-spa/' style='background: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;'>Ir a Pet Spa</a></p>";
echo "<p><a href='http://localhost/phpmyadmin/' style='background: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;'>phpMyAdmin</a></p>";
echo "<p><a href='http://localhost/pet-spa/test.html' style='background: #f97316; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;'>Página de Prueba</a></p>";
echo "</div>";

echo "
    </div>
</body>
</html>";
?>
