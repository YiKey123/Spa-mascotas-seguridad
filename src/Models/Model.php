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

            if ($stmt === false) {
                $error = $this->db->error ?: 'Error preparando consulta';
                Logger::error("Query prepare error: " . $error, ['sql' => $sql]);
                throw new Exception('Error preparando consulta');
            }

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
     * Convierte un statement SELECT a una fila asociativa.
     */
    protected function fetchAssocFromStatement($stmt) {
        if (method_exists($stmt, 'get_result')) {
            $result = $stmt->get_result();
            if ($result instanceof mysqli_result) {
                return $result->fetch_assoc();
            }
        }

        $meta = $stmt->result_metadata();
        if (!$meta) {
            return null;
        }

        $row = [];
        $bindValues = [];
        foreach ($meta->fetch_fields() as $field) {
            $row[$field->name] = null;
            $bindValues[] = &$row[$field->name];
        }

        call_user_func_array([$stmt, 'bind_result'], $bindValues);

        if ($stmt->fetch()) {
            return $row;
        }

        return null;
    }

    /**
     * Convierte un statement SELECT a un array de filas asociativas.
     */
    protected function fetchAllFromStatement($stmt) {
        if (method_exists($stmt, 'get_result')) {
            $result = $stmt->get_result();
            if ($result instanceof mysqli_result) {
                $rows = [];
                while ($row = $result->fetch_assoc()) {
                    $rows[] = $row;
                }
                return $rows;
            }
        }

        $meta = $stmt->result_metadata();
        if (!$meta) {
            return [];
        }

        $rows = [];
        $row = [];
        $bindValues = [];
        foreach ($meta->fetch_fields() as $field) {
            $row[$field->name] = null;
            $bindValues[] = &$row[$field->name];
        }

        call_user_func_array([$stmt, 'bind_result'], $bindValues);

        while ($stmt->fetch()) {
            $rows[] = array_map(static function ($value) {
                return $value;
            }, $row);
        }

        return $rows;
    }

    /**
     * Ejecuta una consulta desde fuera del modelo
     */
    public function runQuery($sql, $types = '', $params = []) {
        return $this->query($sql, $types, $params);
    }

    /**
     * Inicia una transacción explícita.
     */
    public function beginTransaction() {
        return $this->db->begin_transaction();
    }

    /**
     * Confirma una transacción explícita.
     */
    public function commit() {
        return $this->db->commit();
    }

    /**
     * Revierte una transacción explícita.
     */
    public function rollback() {
        return $this->db->rollback();
    }
    
    /**
     * Obtiene un resultado
     */
    protected function fetch($sql, $types = '', $params = []) {
        $stmt = $this->query($sql, $types, $params);
        return $this->fetchAssocFromStatement($stmt);
    }
    
    /**
     * Obtiene múltiples resultados
     */
    protected function fetchAll($sql, $types = '', $params = []) {
        $stmt = $this->query($sql, $types, $params);
        return $this->fetchAllFromStatement($stmt);
    }

    /**
     * Ejecuta un SELECT y devuelve una sola fila desde código externo.
     */
    public function fetchOneQuery($sql, $types = '', $params = []) {
        $stmt = $this->query($sql, $types, $params);
        return $this->fetchAssocFromStatement($stmt);
    }

    /**
     * Ejecuta un SELECT y devuelve varias filas desde código externo.
     */
    public function fetchAllQuery($sql, $types = '', $params = []) {
        $stmt = $this->query($sql, $types, $params);
        return $this->fetchAllFromStatement($stmt);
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
