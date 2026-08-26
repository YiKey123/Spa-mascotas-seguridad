<?php
/**
 * Modelo Cliente
 * Representa la tabla clientes
 */

require_once __DIR__ . '/Model.php';

class Cliente extends Model {
    protected $table = 'clientes';
    
    /**
     * Obtiene un cliente por usuario_id
     */
    public function findByUsuarioId($usuarioId) {
        $sql = "SELECT * FROM {$this->table} WHERE usuario_id = ?";
        return $this->fetch($sql, 'i', [$usuarioId]);
    }
    
    /**
     * Crea un nuevo cliente
     */
    public function create($data) {
        $sql = "INSERT INTO {$this->table} 
                (usuario_id, preferencias_notificacion, horarios_preferidos)
                VALUES (?, ?, ?)";
        
        $stmt = $this->query($sql, 'iss', [
            $data['usuario_id'],
            $data['preferencias_notificacion'] ?? 'email,sms',
            $data['horarios_preferidos'] ?? 'mañana,tarde'
        ]);
        
        return $this->lastInsertId();
    }
}
