<?php
/**
 * DTO para Registro de Cliente
 */

class RegisterDTO {
    public $nombre_completo;
    public $email;
    public $password;
    public $password_confirmation;
    public $telefono;
    public $ci;
    public $direccion_fisica;
    public $aceptar_terminos;
    public $rol_id;
    
    public function __construct($data) {
        $this->nombre_completo = $data['nombre_completo'] ?? null;
        $this->email = $data['email'] ?? null;
        $this->password = $data['password'] ?? null;
        $this->password_confirmation = $data['password_confirmation'] ?? null;
        $this->telefono = $data['telefono'] ?? null;
        $this->ci = $data['ci'] ?? null;
        $this->direccion_fisica = $data['direccion_fisica'] ?? null;
        $this->aceptar_terminos = $data['aceptar_terminos'] ?? false;
        $this->rol_id = $data['rol_id'] ?? null;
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
        
        if ($this->password !== $this->password_confirmation) {
            $errors['password_confirmation'] = 'Las contraseñas no coinciden';
        }
        
        if (empty($this->ci)) {
            $errors['ci'] = 'El CI es requerido';
        }
        
        if (!$this->aceptar_terminos) {
            $errors['aceptar_terminos'] = 'Debe aceptar los términos y condiciones';
        }

        if ($this->rol_id !== null && (int)$this->rol_id !== 4) {
            $errors['rol_id'] = 'El registro público solo permite crear cuentas de Cliente / Dueño de Mascota';
        }
        
        return $errors;
    }
}
