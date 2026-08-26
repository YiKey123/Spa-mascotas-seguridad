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
        return $this->fetch($sql, 's', [$usuarioId]);
    }
    
    /**
     * Crea un nuevo cliente
     */
    public function create($data) {
        $idCliente = $data['id_cliente'] ?? Helper::generateUUID();
        $preferenciasNotificacion = $data['preferencias_notificacion'] ?? json_encode(['email', 'sms']);
        $horariosPreferidos = $data['horarios_preferidos'] ?? json_encode(['mañana', 'tarde']);
        $sql = "INSERT INTO {$this->table} 
                (id_cliente, usuario_id, preferencias_notificacion, horarios_preferidos)
                VALUES (?, ?, ?, ?)";
        
        $stmt = $this->query($sql, 'ssss', [
            $idCliente,
            $data['usuario_id'],
            $preferenciasNotificacion,
            $horariosPreferidos
        ]);

        return $idCliente;
    }
}
