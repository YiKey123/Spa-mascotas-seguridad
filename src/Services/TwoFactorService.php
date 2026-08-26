<?php
/**
 * Servicio de 2FA (Two-Factor Authentication)
 * Implementa TOTP compatible con Google Authenticator
 */

class TwoFactorService {
    private $appName;
    private $issuer;
    private $digits = 6;
    private $period = 30;
    
    public function __construct() {
        $config = require __DIR__ . '/../../config/auth.php';
        $this->appName = $config['2fa']['app_name'];
        $this->issuer = $config['2fa']['issuer'];
    }
    
    /**
     * Genera un nuevo secret TOTP
     */
    public function generateSecret() {
        return $this->base32Encode(random_bytes(32));
    }
    
    /**
     * Genera el código QR URI
     */
    public function getQRUri($email, $secret) {
        $label = "{$this->appName}:$email";
        $issuer = $this->issuer;
        
        $params = [
            'secret' => $secret,
            'issuer' => $issuer,
            'algorithm' => 'SHA1',
            'digits' => $this->digits,
            'period' => $this->period
        ];
        
        $uri = "otpauth://totp/$label?";
        
        foreach ($params as $key => $value) {
            $uri .= urlencode($key) . '=' . urlencode($value) . '&';
        }
        
        return rtrim($uri, '&');
    }
    
    /**
     * Genera QR en formato SVG o URL
     */
    public function generateQRCode($email, $secret) {
        $uri = $this->getQRUri($email, $secret);
        
        // Retorna URL de Google Charts para generar QR
        // En producción, usa una librería como phpqrcode
        $qrUrl = 'https://chart.googleapis.com/chart?chs=300x300&chld=M|0&cht=qr&chl=' . urlencode($uri);
        
        return [
            'uri' => $uri,
            'qr_code_url' => $qrUrl
        ];
    }
    
    /**
     * Verifica un código TOTP
     */
    public function verifyCode($secret, $code) {
        // Elimina espacios
        $code = str_replace(' ', '', $code);
        
        // Verifica que sea 6 dígitos
        if (!preg_match('/^\d{6}$/', $code)) {
            return false;
        }
        
        // Verifica el código actual y los 2 anteriores/posteriores (ventana de tolerancia)
        $timeWindow = 1;
        $now = floor(time() / $this->period);
        
        for ($i = -$timeWindow; $i <= $timeWindow; $i++) {
            $hash = hash_hmac(
                'sha1',
                pack('N*', 0) . pack('N', $now + $i),
                $this->base32Decode($secret),
                true
            );
            
            $offset = ord($hash[strlen($hash) - 1]) & 0x0F;
            $value = unpack('N', substr($hash, $offset, 4))[1];
            $value = ($value & 0x7FFFFFFF) % pow(10, $this->digits);
            
            if ((int)$value === (int)$code) {
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * Base32 encode
     */
    private function base32Encode($input) {
        $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $encoded = '';
        $len = strlen($input);
        
        for ($i = 0; $i < $len; $i += 5) {
            $chunk = substr($input, $i, 5);
            $buffer = array_values(unpack('C*', $chunk));
            
            $encoded .= $alphabet[($buffer[0] >> 3) & 31];
            $encoded .= $alphabet[((($buffer[0] & 0x07) << 2) | (isset($buffer[1]) ? ($buffer[1] >> 6) & 3 : 0)) & 31];
            
            if (isset($buffer[1])) {
                $encoded .= $alphabet[($buffer[1] >> 1) & 31];
                $encoded .= $alphabet[((($buffer[1] & 0x01) << 4) | (isset($buffer[2]) ? ($buffer[2] >> 4) & 15 : 0)) & 31];
            } else {
                $encoded .= '====';
                break;
            }
            
            if (isset($buffer[2])) {
                $encoded .= $alphabet[((($buffer[2] & 0x0F) << 1) | (isset($buffer[3]) ? ($buffer[3] >> 7) & 1 : 0)) & 31];
            } else {
                $encoded .= '===';
                break;
            }
            
            if (isset($buffer[3])) {
                $encoded .= $alphabet[($buffer[3] >> 2) & 31];
                $encoded .= $alphabet[((($buffer[3] & 0x03) << 3) | (isset($buffer[4]) ? ($buffer[4] >> 5) & 7 : 0)) & 31];
            } else {
                $encoded .= '==';
                break;
            }
            
            if (isset($buffer[4])) {
                $encoded .= $alphabet[$buffer[4] & 31];
            } else {
                $encoded .= '=';
                break;
            }
        }
        
        return $encoded;
    }
    
    /**
     * Base32 decode
     */
    private function base32Decode($input) {
        $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $input = strtoupper($input);
        $decoded = '';
        
        for ($i = 0; $i < strlen($input); $i += 8) {
            $chunk = substr($input, $i, 8);
            
            $buffer = [];
            for ($j = 0; $j < 8; $j++) {
                if ($chunk[$j] !== '=') {
                    $buffer[] = strpos($alphabet, $chunk[$j]);
                }
            }
            
            if (count($buffer) >= 2) {
                $decoded .= chr(($buffer[0] << 3) | ($buffer[1] >> 2));
            }
            if (count($buffer) >= 4) {
                $decoded .= chr((($buffer[1] & 0x03) << 6) | ($buffer[2] << 1) | ($buffer[3] >> 4));
            }
            if (count($buffer) >= 5) {
                $decoded .= chr((($buffer[3] & 0x0F) << 4) | ($buffer[4] >> 1));
            }
            if (count($buffer) >= 7) {
                $decoded .= chr((($buffer[4] & 0x01) << 7) | ($buffer[5] << 2) | ($buffer[6] >> 3));
            }
            if (count($buffer) >= 8) {
                $decoded .= chr((($buffer[6] & 0x07) << 5) | $buffer[7]);
            }
        }
        
        return $decoded;
    }
}
