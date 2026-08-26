<?php
/**
 * DTO para Configuración de 2FA
 */

class Setup2FADTO {
    public $secret;
    public $qr_code;
    
    public function __construct($secret, $qrCode) {
        $this->secret = $secret;
        $this->qr_code = $qrCode;
    }
}

/**
 * DTO para Verificación de 2FA
 */

class Verify2FADTO {
    public $code;
    public $remember_device;
    
    public function __construct($data) {
        $this->code = $data['code'] ?? null;
        $this->remember_device = $data['remember_device'] ?? false;
    }
    
    public function validate() {
        $errors = [];
        
        if (empty($this->code) || !preg_match('/^\d{6}$/', $this->code)) {
            $errors['code'] = 'Código de 6 dígitos requerido';
        }
        
        return $errors;
    }
}
