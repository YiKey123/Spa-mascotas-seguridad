<?php
/**
 * Modelo UserSession
 * Maneja las sesiones de usuario
 */

require_once __DIR__ . '/Model.php';

class UserSession extends Model {
    protected $table = 'user_sessions';
    
    /**
     * Crea una nueva sesión
     */
    public function create($data) {
        $idSesion = $data['id_sesion'] ?? Helper::generateUUID();
        $sql = "INSERT INTO {$this->table} 
                (id_sesion, usuario_id, token_jwt, refresh_token, ip_address, user_agent, fecha_expiracion, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, NOW())";
        
        $stmt = $this->query($sql, 'sssssss', [
            $idSesion,
            $data['usuario_id'],
            $data['token_jwt'],
            $data['refresh_token'],
            $data['ip_address'],
            $data['user_agent'],
            $data['fecha_expiracion']
        ]);

        return $idSesion;
    }
    
    /**
     * Obtiene una sesión por usuario
     */
    public function findByUsuarioId($usuarioId) {
        $sql = "SELECT * FROM {$this->table} WHERE usuario_id = ? AND fecha_expiracion > NOW() ORDER BY created_at DESC";
        return $this->fetchAll($sql, 's', [$usuarioId]);
    }
    
    /**
     * Obtiene una sesión por token
     */
    public function findByToken($token) {
        $sql = "SELECT * FROM {$this->table} WHERE token_jwt = ? AND fecha_expiracion > NOW()";
        return $this->fetch($sql, 's', [$token]);
    }
    
    /**
     * Obtiene una sesión por refresh token
     */
    public function findByRefreshToken($refreshToken) {
        $sql = "SELECT * FROM {$this->table} WHERE refresh_token = ? AND fecha_expiracion > NOW()";
        return $this->fetch($sql, 's', [$refreshToken]);
    }
    
    /**
     * Elimina una sesión
     */
    public function delete($id) {
        $sql = "DELETE FROM {$this->table} WHERE id_sesion = ?";
        $this->query($sql, 's', [$id]);
        return $this->affectedRows() > 0;
    }
    
    /**
     * Elimina todas las sesiones de un usuario
     */
    public function deleteUserSessions($usuarioId) {
        $sql = "DELETE FROM {$this->table} WHERE usuario_id = ?";
        $this->query($sql, 's', [$usuarioId]);
        return $this->affectedRows();
    }
    
    /**
     * Limpia sesiones expiradas
     */
    public function deleteExpired() {
        $sql = "DELETE FROM {$this->table} WHERE fecha_expiracion < NOW()";
        $this->query($sql, '');
        return $this->affectedRows();
    }
}
