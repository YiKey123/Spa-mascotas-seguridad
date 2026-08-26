<?php
/**
 * JWT Token Handler
 * Manejo seguro de JWT para autenticación
 */

class JWT {
    private static $algorithm = 'HS256';
    
    /**
     * Crea un JWT
     */
    public static function encode($payload) {
        $config = require __DIR__ . '/../../config/auth.php';
        $secret = $config['jwt']['secret'];
        $expiresIn = $config['jwt']['expires_in'];
        
        // Header
        $header = ['alg' => self::$algorithm, 'typ' => 'JWT'];
        
        // Payload
        $payload['iat'] = time();
        $payload['exp'] = time() + $expiresIn;
        
        $headerEncoded = self::base64urlEncode(json_encode($header));
        $payloadEncoded = self::base64urlEncode(json_encode($payload));
        
        $signatureInput = $headerEncoded . '.' . $payloadEncoded;
        $signature = self::base64urlEncode(hash_hmac('sha256', $signatureInput, $secret, true));
        
        return $signatureInput . '.' . $signature;
    }

    /**
     * Crea un JWT con expiración personalizada en segundos
     */
    public static function encodeWithExpiry($payload, $expirySeconds) {
        $config = require __DIR__ . '/../../config/auth.php';
        $secret = $config['jwt']['secret'];

        $header = ['alg' => self::$algorithm, 'typ' => 'JWT'];
        $payload['iat'] = time();
        $payload['exp'] = time() + (int)$expirySeconds;

        $headerEncoded = self::base64urlEncode(json_encode($header));
        $payloadEncoded = self::base64urlEncode(json_encode($payload));

        $signatureInput = $headerEncoded . '.' . $payloadEncoded;
        $signature = self::base64urlEncode(hash_hmac('sha256', $signatureInput, $secret, true));

        return $signatureInput . '.' . $signature;
    }
    
    /**
     * Valida y decodifica un JWT
     */
    public static function decode($token) {
        $config = require __DIR__ . '/../../config/auth.php';
        $secret = $config['jwt']['secret'];
        
        $parts = explode('.', $token);
        
        if (count($parts) !== 3) {
            return null;
        }
        
        list($headerEncoded, $payloadEncoded, $signatureEncoded) = $parts;
        
        // Verifica firma
        $signatureInput = $headerEncoded . '.' . $payloadEncoded;
        $expectedSignature = self::base64urlEncode(hash_hmac('sha256', $signatureInput, $secret, true));
        
        if ($signatureEncoded !== $expectedSignature) {
            return null;
        }
        
        // Decodifica payload
        $payload = json_decode(self::base64urlDecode($payloadEncoded), true);
        
        // Valida expiración
        if (isset($payload['exp']) && $payload['exp'] < time()) {
            return null;
        }
        
        return $payload;
    }
    
    /**
     * Crea un Refresh Token
     */
    public static function encodeRefreshToken($payload) {
        $config = require __DIR__ . '/../../config/auth.php';
        $secret = $config['refresh_token']['secret'];
        $expiresIn = $config['refresh_token']['expires_in'];
        
        $header = ['alg' => self::$algorithm, 'typ' => 'JWT'];
        $payload['iat'] = time();
        $payload['exp'] = time() + $expiresIn;
        $payload['type'] = 'refresh';
        
        $headerEncoded = self::base64urlEncode(json_encode($header));
        $payloadEncoded = self::base64urlEncode(json_encode($payload));
        
        $signatureInput = $headerEncoded . '.' . $payloadEncoded;
        $signature = self::base64urlEncode(hash_hmac('sha256', $signatureInput, $secret, true));
        
        return $signatureInput . '.' . $signature;
    }
    
    /**
     * Valida un Refresh Token
     */
    public static function decodeRefreshToken($token) {
        $config = require __DIR__ . '/../../config/auth.php';
        $secret = $config['refresh_token']['secret'];
        
        $parts = explode('.', $token);
        
        if (count($parts) !== 3) {
            return null;
        }
        
        list($headerEncoded, $payloadEncoded, $signatureEncoded) = $parts;
        
        $signatureInput = $headerEncoded . '.' . $payloadEncoded;
        $expectedSignature = self::base64urlEncode(hash_hmac('sha256', $signatureInput, $secret, true));
        
        if ($signatureEncoded !== $expectedSignature) {
            return null;
        }
        
        $payload = json_decode(self::base64urlDecode($payloadEncoded), true);
        
        if (isset($payload['exp']) && $payload['exp'] < time()) {
            return null;
        }
        
        if (($payload['type'] ?? null) !== 'refresh') {
            return null;
        }
        
        return $payload;
    }
    
    /**
     * Obtiene el token del header Authorization
     */
    public static function getToken() {
        $headers = function_exists('getallheaders') ? getallheaders() : [];
        $authHeader = $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? ($headers['Authorization'] ?? null)
            ?? ($headers['authorization'] ?? null)
            ?? '';
        
        if (preg_match('/Bearer\s+(.+)/i', $authHeader, $matches)) {
            return $matches[1];
        }
        
        return null;
    }
    
    /**
     * Base64 URL encode
     */
    private static function base64urlEncode($str) {
        return rtrim(strtr(base64_encode($str), '+/', '-_'), '=');
    }
    
    /**
     * Base64 URL decode
     */
    private static function base64urlDecode($str) {
        return base64_decode(strtr($str, '-_', '+/') . str_repeat('=', 4 - strlen($str) % 4));
    }
}
