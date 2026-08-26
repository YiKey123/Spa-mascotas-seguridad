<?php
/**
 * Modelo UsuarioTemporal
 * Maneja datos temporales como tokens de verificación
 */

require_once __DIR__ . '/Model.php';

class UsuarioTemporal extends Model {
    protected $table = 'usuarios_temporales';
    
    /**
     * Crea un registro temporal
     */
    public function create($data) {
        $sql = "INSERT INTO {$this->table} 
                (email, token_validacion, fecha_expiracion, datos_json, fecha_creacion)
                VALUES (?, ?, ?, ?, NOW())";
        
        $stmt = $this->query($sql, 'ssss', [
            $data['email'],
            $data['token_validacion'],
            $data['fecha_expiracion'],
            $data['datos_json']
        ]);
        
        return $this->lastInsertId();
    }
    
    /**
     * Obtiene un registro por token
     */
    public function findByToken($token) {
        $sql = "SELECT * FROM {$this->table} WHERE token_validacion = ? AND fecha_expiracion > NOW()";
        return $this->fetch($sql, 's', [$token]);
    }
    
    /**
     * Obtiene un registro por email
     */
    public function findByEmail($email) {
        $sql = "SELECT * FROM {$this->table} WHERE email = ? AND fecha_expiracion > NOW()";
        return $this->fetch($sql, 's', [$email]);
    }
    
    /**
     * Elimina un registro
     */
    public function delete($id) {
        $sql = "DELETE FROM {$this->table} WHERE id_temp = ?";
        $this->query($sql, 'i', [$id]);
        return $this->affectedRows() > 0;
    }
    
    /**
     * Limpia registros expirados
     */
    public function deleteExpired() {
        $sql = "DELETE FROM {$this->table} WHERE fecha_expiracion < NOW()";
        $this->query($sql, '');
        return $this->affectedRows();
    }
}
