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
        $idTemp = $data['id_temp'] ?? Helper::generateUUID();
        $sql = "INSERT INTO {$this->table} 
                (id_temp, email, token_validacion, fecha_expiracion, datos_json, fecha_creacion)
                VALUES (?, ?, ?, ?, ?, NOW())";
        
        $stmt = $this->query($sql, 'sssss', [
            $idTemp,
            $data['email'],
            $data['token_validacion'],
            $data['fecha_expiracion'],
            $data['datos_json']
        ]);

        return $idTemp;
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
        $this->query($sql, 's', [$id]);
        return $this->affectedRows() > 0;
    }

    /**
     * Actualiza campos de un registro buscando por token
     */
    public function updateByToken($token, $data) {
        $fields = [];
        $params = [];
        $types = '';

        if (isset($data['datos_json'])) {
            $fields[] = 'datos_json = ?';
            $params[] = $data['datos_json'];
            $types .= 's';
        }

        if (empty($fields)) return false;

        $params[] = $token;
        $types .= 's';

        $sql = "UPDATE {$this->table} SET " . implode(', ', $fields) . " WHERE token_validacion = ?";
        $this->query($sql, $types, $params);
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
