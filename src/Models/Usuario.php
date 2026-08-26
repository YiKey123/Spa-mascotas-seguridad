<?php
/**
 * Modelo Usuario
 * Representa la tabla usuarios
 */

require_once __DIR__ . '/Model.php';

class Usuario extends Model {
    protected $table = 'usuarios';
    
    /**
     * Obtiene un usuario por email
     */
    public function findByEmail($email) {
        $sql = "SELECT * FROM {$this->table} WHERE email = ?";
        return $this->fetch($sql, 's', [$email]);
    }
    
    /**
     * Obtiene un usuario por ID
     */
    public function findById($id) {
        $sql = "SELECT * FROM {$this->table} WHERE id_usuario = ?";
        return $this->fetch($sql, 's', [$id]);
    }
    
    /**
     * Obtiene todos los usuarios por rol
     */
    public function findByRole($rolId) {
        $sql = "SELECT * FROM {$this->table} WHERE rol_id = ? AND activo = 1";
        return $this->fetchAll($sql, 'i', [$rolId]);
    }
    
    /**
     * Crea un nuevo usuario
     */
    public function create($data) {
        $idUsuario = $data['id_usuario'] ?? Helper::generateUUID();

        $sql = "INSERT INTO {$this->table}
            (id_usuario, rol_id, nombre_completo, email, telefono, ci, direccion_fisica, password_hash, esta_verificado, activo, fecha_registro)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())";

        $this->query($sql, 'sissssssi', [
            $idUsuario,
            (int)$data['rol_id'],
            $data['nombre_completo'],
            $data['email'],
            $data['telefono'] ?? '',
            $data['ci'] ?? '',
            $data['direccion_fisica'] ?? '',
            $data['password_hash'],
            (int)($data['esta_verificado'] ?? 0)
        ]);

        return $idUsuario;
    }
    
    /**
     * Actualiza un usuario
     */
    public function update($id, $data) {
        $allowedFields = ['nombre_completo', 'telefono', 'direccion_fisica', 'activo'];
        $fields = [];
        $params = [];
        $types = '';
        
        foreach ($allowedFields as $field) {
            if (isset($data[$field])) {
                $fields[] = "$field = ?";
                $params[] = $data[$field];
                $types .= is_int($data[$field]) ? 'i' : 's';
            }
        }
        
        if (empty($fields)) {
            return false;
        }
        
        $params[] = $id;
        $types .= 's';
        
        $sql = "UPDATE {$this->table} SET " . implode(', ', $fields) . " WHERE id_usuario = ?";
        $this->query($sql, $types, $params);
        
        return $this->affectedRows() > 0;
    }
    
    /**
     * Actualiza la contraseña
     */
    public function updatePassword($id, $passwordHash) {
        $sql = "UPDATE {$this->table} SET password_hash = ? WHERE id_usuario = ?";
        $this->query($sql, 'ss', [$passwordHash, $id]);
        return $this->affectedRows() > 0;
    }
    
    /**
     * Actualiza el estado de verificación
     */
    public function updateVerificationStatus($id, $verified) {
        $sql = "UPDATE {$this->table} SET esta_verificado = ? WHERE id_usuario = ?";
        $this->query($sql, 'is', [$verified ? 1 : 0, $id]);
        return $this->affectedRows() > 0;
    }

    /**
     * Actualiza 2FA
     */
    public function update2FA($id, $secret, $enabled) {
        $sql = "UPDATE {$this->table} SET two_factor_secret = ?, two_factor_enabled = ? WHERE id_usuario = ?";
        $this->query($sql, 'sis', [$secret, $enabled ? 1 : 0, $id]);
        return $this->affectedRows() > 0;
    }
    
    /**
     * Actualiza intentos fallidos y bloqueo
     */
    public function updateLoginAttempts($id, $attempts, $blockedUntil = null) {
        $sql = "UPDATE {$this->table} SET intentos_fallidos = ?, bloqueado_hasta = ? WHERE id_usuario = ?";
        $this->query($sql, 'iss', [$attempts, $blockedUntil, $id]);
        return $this->affectedRows() > 0;
    }
    
    /**
     * Actualiza último acceso
     */
    public function updateLastAccess($id) {
        $sql = "UPDATE {$this->table} SET ultimo_acceso = NOW() WHERE id_usuario = ?";
        $this->query($sql, 's', [$id]);
        return $this->affectedRows() > 0;
    }
    
    /**
     * Verifica si el email existe
     */
    public function emailExists($email) {
        $sql = "SELECT id_usuario FROM {$this->table} WHERE email = ?";
        return $this->fetch($sql, 's', [$email]) !== null;
    }
    
    /**
     * Desactiva un usuario
     */
    public function deactivate($id) {
        $sql = "UPDATE {$this->table} SET activo = 0 WHERE id_usuario = ?";
        $this->query($sql, 's', [$id]);
        return $this->affectedRows() > 0;
    }
    
    /**
     * Activa un usuario
     */
    public function activate($id) {
        $sql = "UPDATE {$this->table} SET activo = 1 WHERE id_usuario = ?";
        $this->query($sql, 's', [$id]);
        return $this->affectedRows() > 0;
    }
}
