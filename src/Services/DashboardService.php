<?php
/**
 * Servicio de Dashboard
 */

require_once __DIR__ . '/../Models/Model.php';

class DashboardService {
    private $db;

    public function __construct() {
        $this->db = new Model();
    }

    /**
     * Obtiene las métricas del dashboard administrativo.
     */
    public function getAdminDashboard() {
        try {
            return [
                'success' => true,
                'data' => [
                    'resumen' => $this->getResumen(),
                    'top_servicios' => $this->getTopServicios(),
                    'ultimas_ventas' => $this->getUltimasVentas(),
                    'metodos_pago' => $this->getMetodosPago(),
                    'productos_bajo_stock' => $this->getProductosBajoStock(),
                ]
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo dashboard administrativo: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al obtener datos del dashboard']
            ];
        }
    }

    private function getResumen() {
        $citasHoy = $this->db->fetchOneQuery(
            "SELECT COUNT(*) AS total_citas_hoy
             FROM citas
             WHERE DATE(fecha_hora_inicio) = CURDATE()"
        );

        $ventasHoy = $this->db->fetchOneQuery(
            "SELECT COUNT(*) AS total_ventas_hoy,
                    COALESCE(SUM(total), 0) AS ingresos_hoy
             FROM ventas
             WHERE DATE(fecha_venta) = CURDATE()"
        );

        $productosBajoStock = $this->db->fetchOneQuery(
            "SELECT COUNT(*) AS productos_bajo_stock
             FROM productos
             WHERE activo = 1
               AND stock_actual <= stock_minimo"
        );

        return [
            'citas_hoy' => (int)($citasHoy['total_citas_hoy'] ?? 0),
            'ventas_hoy' => (int)($ventasHoy['total_ventas_hoy'] ?? 0),
            'ingresos_hoy' => (float)($ventasHoy['ingresos_hoy'] ?? 0),
            'productos_bajo_stock' => (int)($productosBajoStock['productos_bajo_stock'] ?? 0),
        ];
    }

    private function getTopServicios() {
        $servicios = $this->db->fetchAllQuery(
            "SELECT s.id_servicio,
                    s.nombre_servicio,
                    COUNT(c.id_cita) AS total_citas,
                    COALESCE(SUM(v.total), 0) AS ingresos_generados
             FROM servicios s
             LEFT JOIN citas c
                 ON c.servicio_id = s.id_servicio
                AND c.fecha_hora_inicio >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
             LEFT JOIN ventas v
                 ON v.cita_id = c.id_cita
             WHERE s.activo = 1
             GROUP BY s.id_servicio, s.nombre_servicio
             HAVING total_citas > 0
             ORDER BY total_citas DESC, ingresos_generados DESC, s.nombre_servicio ASC
             LIMIT 5"
        );

        return $servicios ?? [];
    }

    private function getUltimasVentas() {
        $ventas = $this->db->fetchAllQuery(
            "SELECT v.id_venta,
                    v.total,
                    v.metodo_pago,
                    v.fecha_venta,
                    COALESCE(u.nombre_completo, 'Cliente no identificado') AS cliente_nombre,
                    COALESCE(s.nombre_servicio, 'Venta general') AS servicio_nombre
             FROM ventas v
             LEFT JOIN citas c ON c.id_cita = v.cita_id
             LEFT JOIN usuarios u ON u.id_usuario = COALESCE(v.cliente_id, c.cliente_id)
             LEFT JOIN servicios s ON s.id_servicio = c.servicio_id
             ORDER BY v.fecha_venta DESC
             LIMIT 5"
        );

        return $ventas ?? [];
    }

    private function getMetodosPago() {
        $metodos = $this->db->fetchAllQuery(
            "SELECT metodo_pago,
                    COUNT(*) AS total_transacciones,
                    COALESCE(SUM(total), 0) AS monto_total
             FROM ventas
             GROUP BY metodo_pago
             ORDER BY monto_total DESC, total_transacciones DESC"
        );

        return $metodos ?? [];
    }

    private function getProductosBajoStock() {
        $productos = $this->db->fetchAllQuery(
            "SELECT id_producto,
                    nombre,
                    stock_actual,
                    stock_minimo,
                    unidad_medida,
                    tipo_producto
             FROM productos
             WHERE activo = 1
               AND stock_actual <= stock_minimo
             ORDER BY (stock_actual / NULLIF(stock_minimo, 0)) ASC, nombre ASC
             LIMIT 8"
        );

        return $productos ?? [];
    }
}