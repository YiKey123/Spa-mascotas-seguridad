<?php
/**
 * DTO para Crear Usuario por Administrador
 */

class CreateStaffDTO {
    public $nombre_completo;
    public $email;
    public $password;
    public $rol_id;
    public $telefono;
    public $ci;
    
    public function __construct($data) {
        $this->nombre_completo = $data['nombre_completo'] ?? null;
        $this->email = $data['email'] ?? null;
        $this->password = $data['password'] ?? null;
        $this->rol_id = $data['rol_id'] ?? null;
        $this->telefono = $data['telefono'] ?? null;
        $this->ci = $data['ci'] ?? null;
    }
    
    public function validate() {
        $errors = [];
        
        if (empty($this->nombre_completo)) {
            $errors['nombre_completo'] = 'El nombre completo es requerido';
        }
        
        if (empty($this->email) || !filter_var($this->email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Email válido requerido';
        }
        
        if (empty($this->password) || strlen($this->password) < 8) {
            $errors['password'] = 'La contraseña debe tener al menos 8 caracteres';
        }
        
        if (!Helper::isPasswordStrong($this->password)) {
            $errors['password'] = 'La contraseña debe contener mayúsculas, números y caracteres especiales';
        }
        
        if (empty($this->rol_id) || !in_array($this->rol_id, [2, 3])) {
            $errors['rol_id'] = 'Rol inválido (debe ser Recepción o Groomer)';
        }
        
        return $errors;
    }
}
