<?php
/**
 * Funciones de utilidad general
 */

class Helper {
    /**
     * Obtiene el método HTTP actual
     */
    public static function getMethod() {
        return $_SERVER['REQUEST_METHOD'];
    }
    
    /**
     * Obtiene la ruta actual
     */
    public static function getRoute() {
        $url = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        return str_replace('/api', '', $url);
    }
    
    /**
     * Obtiene los parámetros de la URL
     */
    public static function getQueryParams() {
        return $_GET;
    }
    
    /**
     * Obtiene los datos del POST/PATCH
     */
    public static function getBody() {
        $body = file_get_contents('php://input');
        $data = json_decode($body, true);
        return $data ?? [];
    }
    
    /**
     * Obtiene un header
     */
    public static function getHeader($name) {
        $name = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
        return $_SERVER[$name] ?? null;
    }
    
    /**
     * Obtiene la IP del cliente
     */
    public static function getClientIP() {
        if (!empty($_SERVER['HTTP_CLIENT_IP'])) {
            return $_SERVER['HTTP_CLIENT_IP'];
        } elseif (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
            return explode(',', $_SERVER['HTTP_X_FORWARDED_FOR'])[0];
        } else {
            return $_SERVER['REMOTE_ADDR'] ?? 'UNKNOWN';
        }
    }
    
    /**
     * Obtiene el User Agent
     */
    public static function getUserAgent() {
        return $_SERVER['HTTP_USER_AGENT'] ?? 'UNKNOWN';
    }
    
    /**
     * Sanitiza input
     */
    public static function sanitize($input) {
        if (is_array($input)) {
            return array_map([self::class, 'sanitize'], $input);
        }
        return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
    }
    
    /**
     * Valida email
     */
    public static function isValidEmail($email) {
        return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
    }
    
    /**
     * Genera UUID v4
     */
    public static function generateUUID() {
        return sprintf(
            '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
            mt_rand(0, 0xffff), mt_rand(0, 0xffff),
            mt_rand(0, 0xffff),
            mt_rand(0, 0x0fff) | 0x4000,
            mt_rand(0, 0x3fff) | 0x8000,
            mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
        );
    }
    
    /**
     * Genera un token aleatorio
     */
    public static function generateToken($length = 32) {
        return bin2hex(random_bytes($length / 2));
    }

    /**
     * Hash de contraseña seguro (prefiere Argon2id si está disponible)
     */
    public static function hashPassword($password) {
        if (defined('PASSWORD_ARGON2ID')) {
            return password_hash($password, PASSWORD_ARGON2ID);
        }
        return password_hash($password, PASSWORD_BCRYPT);
    }

    /**
     * Verifica una contraseña contra un hash
     */
    public static function verifyPassword($password, $hash) {
        return password_verify($password, $hash);
    }
    
    /**
     * Verifica si una contraseña cumple los requisitos
     */
    public static function isPasswordStrong($password) {
        $config = require __DIR__ . '/../../config/app.php';
        
        if (strlen($password) < $config['password_min_length']) {
            return false;
        }
        
        if ($config['password_require_uppercase'] && !preg_match('/[A-Z]/', $password)) {
            return false;
        }
        
        if ($config['password_require_numbers'] && !preg_match('/[0-9]/', $password)) {
            return false;
        }
        
        if ($config['password_require_special'] && !preg_match('/[!@#$%^&*(),.?":{}|<>]/', $password)) {
            return false;
        }
        
        return true;
    }
    
    /**
     * Obtiene la fortaleza de una contraseña
     */
    public static function getPasswordStrength($password) {
        $strength = 0;
        
        if (strlen($password) >= 8) $strength += 20;
        if (strlen($password) >= 12) $strength += 20;
        if (preg_match('/[a-z]/', $password)) $strength += 15;
        if (preg_match('/[A-Z]/', $password)) $strength += 15;
        if (preg_match('/[0-9]/', $password)) $strength += 15;
        if (preg_match('/[!@#$%^&*(),.?":{}|<>]/', $password)) $strength += 15;
        
        return min($strength, 100);
    }
    
    /**
     * Convierte minutos a segundos
     */
    public static function minutesToSeconds($minutes) {
        return $minutes * 60;
    }
    
    /**
     * Obtiene timestamp actual
     */
    public static function now() {
        return date('Y-m-d H:i:s');
    }
    
    /**
     * Suma minutos a una fecha
     */
    public static function addMinutesToNow($minutes) {
        return date('Y-m-d H:i:s', strtotime("+$minutes minutes"));
    }
}
