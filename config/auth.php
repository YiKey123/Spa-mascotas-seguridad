<?php
/**
 * Configuración de Autenticación
 */

return [
    'jwt' => [
        'secret' => getenv('JWT_SECRET') ?: 'default_secret_change_me',
        'expires_in' => getenv('JWT_EXPIRES_IN') ?: 28800, // 8 horas
        'algorithm' => 'HS256',
    ],
    
    'refresh_token' => [
        'secret' => getenv('REFRESH_TOKEN_SECRET') ?: 'default_refresh_secret',
        'expires_in' => getenv('REFRESH_TOKEN_EXPIRES_IN') ?: 604800, // 7 días
    ],
    
    '2fa' => [
        'app_name' => getenv('TOTP_APP_NAME') ?: 'Pet Spa',
        'issuer' => getenv('TOTP_ISSUER') ?: 'Pet Spa',
        'digits' => 6,
        'period' => 30,
    ],
    
    'google_oauth' => [
        'client_id' => getenv('GOOGLE_CLIENT_ID'),
        'client_secret' => getenv('GOOGLE_CLIENT_SECRET'),
        'callback_url' => getenv('GOOGLE_CALLBACK_URL'),
        'scopes' => ['openid', 'email', 'profile'],
    ],
];
