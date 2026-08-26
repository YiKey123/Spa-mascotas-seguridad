<?php
/**
 * Configuración General de la Aplicación
 */

return [
    'app_name' => 'Pet Spa',
    'app_env' => getenv('APP_ENV') ?: 'production',
    'app_debug' => getenv('APP_DEBUG') ?: false,
    'app_url' => getenv('APP_URL') ?: 'http://localhost:8000',
    'frontend_url' => getenv('FRONTEND_URL') ?: 'http://localhost:3000',
    
    // Rutas
    'base_path' => dirname(dirname(__FILE__)),
    
    // CORS
    'cors' => [
        'allowed_origins' => [
            getenv('FRONTEND_URL') ?: 'http://localhost:3000',
            'http://localhost:3000',
            'http://localhost:8000'
        ],
        'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        'allowed_headers' => ['Content-Type', 'Authorization', 'X-Requested-With'],
    ],
    
    // Validaciones
    'password_min_length' => 8,
    'password_require_uppercase' => true,
    'password_require_numbers' => true,
    'password_require_special' => true,
    
    // Seguridad
    'max_login_attempts' => 5,
    'lockout_minutes' => 15,
    'email_verification_expiration_minutes' => 15,
    'password_reset_expiration_minutes' => 30,
    'session_inactivity_minutes' => 480,
    
    // Roles
    'roles' => [
        'administrador' => 1,
        'recepcion' => 2,
        'groomer' => 3,
        'cliente' => 4,
    ],
];
