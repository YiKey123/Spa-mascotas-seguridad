<?php
/**
 * DTO para Login
 */

class LoginDTO {
    public $email;
    public $password;
    public $remember_me;
    
    public function __construct($data) {
        $this->email = $data['email'] ?? null;
        $this->password = $data['password'] ?? null;
        $this->remember_me = $data['remember_me'] ?? false;
    }
    
    public function validate() {
        $errors = [];
        
        if (empty($this->email) || !filter_var($this->email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Email válido requerido';
        }
        
        if (empty($this->password)) {
            $errors['password'] = 'La contraseña es requerida';
        }
        
        return $errors;
    }
}
