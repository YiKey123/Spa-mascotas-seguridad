<?php
/**
 * DTO para Cambio de Contraseña
 */

class ChangePasswordDTO {
    public $current_password;
    public $new_password;
    public $new_password_confirmation;
    
    public function __construct($data) {
        $this->current_password = $data['current_password'] ?? null;
        $this->new_password = $data['new_password'] ?? null;
        $this->new_password_confirmation = $data['new_password_confirmation'] ?? null;
    }
    
    public function validate() {
        $errors = [];
        
        if (empty($this->current_password)) {
            $errors['current_password'] = 'La contraseña actual es requerida';
        }
        
        if (empty($this->new_password)) {
            $errors['new_password'] = 'La nueva contraseña es requerida';
        }
        
        if ($this->new_password !== $this->new_password_confirmation) {
            $errors['new_password_confirmation'] = 'Las contraseñas no coinciden';
        }
        
        if (!Helper::isPasswordStrong($this->new_password)) {
            $errors['new_password'] = 'La contraseña debe contener mayúsculas, números y caracteres especiales';
        }
        
        return $errors;
    }
}
