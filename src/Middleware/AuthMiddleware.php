<?php
/**
 * Middleware de Autenticación JWT
 */

class AuthMiddleware {
    /**
     * Verifica el JWT en el header Authorization
     */
    public static function verify() {
        $token = JWT::getToken();
        
        if (!$token) {
            Response::unauthorized('Token no proporcionado');
        }
        
        $decoded = JWT::decode($token);
        
        if (!$decoded) {
            Response::unauthorized('Token inválido o expirado');
        }
        
        return $decoded;
    }
    
    /**
     * Obtiene el usuario autenticado
     */
    public static function getAuthenticatedUser() {
        $payload = self::verify();
        return [
            'usuario_id' => $payload['usuario_id'],
            'rol_id' => $payload['rol_id'],
            'email' => $payload['email'],
            'nombre_completo' => $payload['nombre_completo']
        ];
    }
}
