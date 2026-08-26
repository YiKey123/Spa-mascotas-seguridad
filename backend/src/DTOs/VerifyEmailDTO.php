<?php
/**
 * DTO para Verificación de Email
 */

class VerifyEmailDTO {
    public $token;
    
    public function __construct($data) {
        $this->token = $data['token'] ?? null;
    }
    
    public function validate() {
        $errors = [];
        
        if (empty($this->token)) {
            $errors['token'] = 'Token de verificación requerido';
        }
        
        return $errors;
    }
}
