<?php
/**
 * Validador de datos
 */

class Validator {
    private $errors = [];
    private $data = [];
    
    public function __construct($data = []) {
        $this->data = $data;
    }
    
    /**
     * Valida que un campo sea requerido
     */
    public function required($field, $message = null) {
        if (empty($this->data[$field])) {
            $this->errors[$field] = $message ?? "$field es requerido";
        }
        return $this;
    }
    
    /**
     * Valida email
     */
    public function email($field, $message = null) {
        if (isset($this->data[$field]) && !filter_var($this->data[$field], FILTER_VALIDATE_EMAIL)) {
            $this->errors[$field] = $message ?? "$field debe ser un email válido";
        }
        return $this;
    }
    
    /**
     * Valida longitud mínima
     */
    public function minLength($field, $min, $message = null) {
        if (isset($this->data[$field]) && strlen($this->data[$field]) < $min) {
            $this->errors[$field] = $message ?? "$field debe tener al menos $min caracteres";
        }
        return $this;
    }
    
    /**
     * Valida longitud máxima
     */
    public function maxLength($field, $max, $message = null) {
        if (isset($this->data[$field]) && strlen($this->data[$field]) > $max) {
            $this->errors[$field] = $message ?? "$field no debe exceder $max caracteres";
        }
        return $this;
    }
    
    /**
     * Valida que dos campos sean iguales
     */
    public function match($field, $matchField, $message = null) {
        if ($this->data[$field] !== $this->data[$matchField]) {
            $this->errors[$field] = $message ?? "$field no coincide con $matchField";
        }
        return $this;
    }
    
    /**
     * Valida un patrón regex
     */
    public function regex($field, $pattern, $message = null) {
        if (isset($this->data[$field]) && !preg_match($pattern, $this->data[$field])) {
            $this->errors[$field] = $message ?? "$field tiene un formato inválido";
        }
        return $this;
    }
    
    /**
     * Valida que sea número
     */
    public function numeric($field, $message = null) {
        if (isset($this->data[$field]) && !is_numeric($this->data[$field])) {
            $this->errors[$field] = $message ?? "$field debe ser un número";
        }
        return $this;
    }
    
    /**
     * Valida que sea booleano
     */
    public function boolean($field, $message = null) {
        if (isset($this->data[$field]) && !is_bool($this->data[$field])) {
            $this->errors[$field] = $message ?? "$field debe ser booleano";
        }
        return $this;
    }
    
    /**
     * Obtiene los errores
     */
    public function getErrors() {
        return $this->errors;
    }
    
    /**
     * Verifica si hay errores
     */
    public function hasErrors() {
        return !empty($this->errors);
    }
    
    /**
     * Valida todo
     */
    public function validate() {
        return !$this->hasErrors();
    }
}
