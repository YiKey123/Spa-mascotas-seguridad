<?php
/**
 * Manejo de respuestas JSON estandarizadas
 */

class Response {
    /**
     * Respuesta exitosa
     */
    public static function success($data = null, $message = 'Operación exitosa', $code = 200) {
        http_response_code($code);
        echo json_encode([
            'success' => true,
            'message' => $message,
            'data' => $data
        ]);
        exit();
    }
    
    /**
     * Respuesta de error
     */
    public static function error($message = 'Error', $code = 400, $errors = null) {
        http_response_code($code);
        echo json_encode([
            'success' => false,
            'message' => $message,
            'errors' => $errors
        ]);
        exit();
    }
    
    /**
     * Respuesta no autorizada
     */
    public static function unauthorized($message = 'No autorizado') {
        self::error($message, 401);
    }
    
    /**
     * Respuesta no permitida
     */
    public static function forbidden($message = 'No permitido') {
        self::error($message, 403);
    }
    
    /**
     * Recurso no encontrado
     */
    public static function notFound($message = 'Recurso no encontrado') {
        self::error($message, 404);
    }
    
    /**
     * Validación fallida
     */
    public static function validationError($errors) {
        self::error('Validación fallida', 422, $errors);
    }
    
    /**
     * Error interno
     */
    public static function serverError($message = 'Error interno del servidor') {
        self::error($message, 500);
    }
}
