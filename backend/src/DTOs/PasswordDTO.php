<?php
/**
 * DTO para Recuperación de Contraseña
 */

class ForgotPasswordDTO {
    public $email;
    
    public function __construct($data) {
        $this->email = $data['email'] ?? null;
    }
    
    public function validate() {
        $errors = [];
        
        if (empty($this->email) || !filter_var($this->email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Email válido requerido';
        }
        
        return $errors;
    }
}

/**
 * DTO para Reestablecimiento de Contraseña
 */

class ResetPasswordDTO {
    public $token;
    public $password;
    public $password_confirmation;
    
    public function __construct($data) {
        $this->token = $data['token'] ?? null;
        $this->password = $data['password'] ?? null;
        $this->password_confirmation = $data['password_confirmation'] ?? null;
    }
    
    public function validate() {
        $errors = [];
        
        if (empty($this->token)) {
            $errors['token'] = 'Token requerido';
        }
        
        if (empty($this->password)) {
            $errors['password'] = 'La nueva contraseña es requerida';
        }
        
        if ($this->password !== $this->password_confirmation) {
            $errors['password_confirmation'] = 'Las contraseñas no coinciden';
        }
        
        if (!Helper::isPasswordStrong($this->password)) {
            $errors['password'] = 'La contraseña debe contener mayúsculas, números y caracteres especiales';
        }
        
        return $errors;
    }
}
