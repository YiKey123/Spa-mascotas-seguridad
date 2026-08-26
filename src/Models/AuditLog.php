<?php
/**
 * Modelo AuditLog
 * Registra auditoría de acciones
 */

require_once __DIR__ . '/Model.php';

class AuditLog extends Model {
    protected $table = 'audit_log';
    
    /**
     * Crea un registro de auditoría
     */
    public function create($data) {
        $idAudit = $data['id_audit'] ?? Helper::generateUUID();
        $sql = "INSERT INTO {$this->table} 
                (id_audit, usuario_id, rol_nombre, accion, tabla_afectada, registro_id, descripcion, ip_address, user_agent, fecha_evento)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())";
        
        $stmt = $this->query($sql, 'sssssssss', [
            $idAudit,
            $data['usuario_id'] ?? null,
            $data['rol_nombre'] ?? 'sin_rol',
            $data['accion'],
            $data['tabla_afectada'] ?? 'N/A',
            $data['registro_id'] ?? null,
            $data['descripcion'] ?? '',
            $data['ip_address'],
            $data['user_agent']
        ]);

        return $idAudit;
    }
    
    /**
     * Obtiene logs de un usuario
     */
    public function findByUsuarioId($usuarioId, $limit = 50) {
        $sql = "SELECT * FROM {$this->table} WHERE usuario_id = ? ORDER BY fecha_evento DESC LIMIT ?";
        return $this->fetchAll($sql, 'si', [$usuarioId, $limit]);
    }
    
    /**
     * Obtiene logs por acción
     */
    public function findByAccion($accion, $limit = 50) {
        $sql = "SELECT * FROM {$this->table} WHERE accion = ? ORDER BY fecha_evento DESC LIMIT ?";
        return $this->fetchAll($sql, 'si', [$accion, $limit]);
    }
    
    /**
     * Obtiene todos los logs
     */
    public function getAll($limit = 100) {
        $sql = "SELECT * FROM {$this->table} ORDER BY fecha_evento DESC LIMIT ?";
        return $this->fetchAll($sql, 'i', [$limit]);
    }
}
