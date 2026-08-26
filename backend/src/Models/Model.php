<?php
/**
 * Modelo Base para todos los modelos
 * Patrón Active Record simplificado
 */

class Model {
    protected $db;
    protected $table;
    
    public function __construct() {
        $this->db = $GLOBALS['db']->getConnection();
    }
    
    /**
     * Ejecuta una consulta
     */
    protected function query($sql, $types = '', $params = []) {
        try {
            $stmt = $this->db->prepare($sql);
            
            if (!empty($params)) {
                $stmt->bind_param($types, ...$params);
            }
            
            if (!$stmt->execute()) {
                throw new Exception($stmt->error ?: 'Error ejecutando consulta');
            }
            return $stmt;
        } catch (Exception $e) {
            Logger::error("Query error: " . $e->getMessage(), ['sql' => $sql]);
            throw new Exception("Error en la consulta");
        }
    }

    /**
     * Ejecuta una consulta desde fuera del modelo
     */
    public function runQuery($sql, $types = '', $params = []) {
        return $this->query($sql, $types, $params);
    }
    
    /**
     * Obtiene un resultado
     */
    protected function fetch($sql, $types = '', $params = []) {
        $stmt = $this->query($sql, $types, $params);
        return $stmt->get_result()->fetch_assoc();
    }
    
    /**
     * Obtiene múltiples resultados
     */
    protected function fetchAll($sql, $types = '', $params = []) {
        $stmt = $this->query($sql, $types, $params);
        $results = [];
        while ($row = $stmt->get_result()->fetch_assoc()) {
            $results[] = $row;
        }
        return $results;
    }
    
    /**
     * Obtiene el último ID insertado
     */
    protected function lastInsertId() {
        return $this->db->insert_id;
    }
    
    /**
     * Obtiene el número de filas afectadas
     */
    protected function affectedRows() {
        return $this->db->affected_rows;
    }
}
