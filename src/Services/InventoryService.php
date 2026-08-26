<?php
/**
 * Servicio de Inventario
 */

require_once __DIR__ . '/../Models/Model.php';

class InventoryService {
    private $db;

    public function __construct() {
        $this->db = new Model();
    }

    public function getInventario() {
        try {
            $productos = $this->db->fetchAllQuery(
                "SELECT p.id_producto,
                        p.nombre,
                        COALESCE(c.nombre_categoria, 'Sin categoría') AS categoria,
                        p.stock_actual,
                        p.stock_minimo,
                        p.precio_venta,
                        p.unidad_medida,
                        p.es_insumo_grooming
                 FROM productos p
                 LEFT JOIN categorias_producto c ON c.id_categoria = p.categoria_id
                 WHERE p.activo = 1
                 ORDER BY p.nombre ASC"
            );

            return ['success' => true, 'data' => $productos ?? []];
        } catch (Exception $e) {
            Logger::error('Error obteniendo inventario: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener inventario']];
        }
    }
}
