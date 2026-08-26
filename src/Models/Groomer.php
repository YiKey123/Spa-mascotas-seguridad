<?php
/**
 * Modelo Groomer
 * Representa la tabla groomers
 */

require_once __DIR__ . '/Model.php';

class Groomer extends Model {
    protected $table = 'groomers';
    
    /**
     * Obtiene un groomer por usuario_id
     */
    public function findByUsuarioId($usuarioId) {
        $sql = "SELECT * FROM {$this->table} WHERE usuario_id = ?";
        return $this->fetch($sql, 's', [$usuarioId]);
    }
    
    /**
     * Crea un nuevo groomer
     */
    public function create($data) {
        $sql = "INSERT INTO {$this->table} 
                (usuario_id, especialidad, turno, capacidad_simultanea, horario_trabajo, rating_promedio, activo)
                VALUES (?, ?, ?, ?, ?, ?, 1)";
        
        $stmt = $this->query($sql, 'sssisd', [
            $data['usuario_id'],
            $data['especialidad'] ?? 'General',
            $data['turno'] ?? 'matutino',
            $data['capacidad_simultanea'] ?? 3,
            $data['horario_trabajo'] ?? '08:00-17:00',
            $data['rating_promedio'] ?? 0.0
        ]);
        
        return $this->lastInsertId();
    }
}
