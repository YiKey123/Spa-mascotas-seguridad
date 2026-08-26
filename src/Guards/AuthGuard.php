<?php
/**
 * Guard de Autenticación
 */

class AuthGuard {
    /**
     * Protege una ruta requiriendo autenticación
     */
    public static function protect() {
        return AuthMiddleware::verify();
    }
    
    /**
     * Verifica si un usuario está autenticado (soft check)
     */
    public static function check() {
        $token = JWT::getToken();
        if (!$token) {
            return false;
        }
        
        $decoded = JWT::decode($token);
        return $decoded !== null;
    }
    
    /**
     * Retorna el usuario autenticado o null
     */
    public static function user() {
        if (!self::check()) {
            return null;
        }
        
        return AuthMiddleware::getAuthenticatedUser();
    }
}
