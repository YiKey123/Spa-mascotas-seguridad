<?php
/**
 * Servicio para notificaciones de clientes.
 */

require_once __DIR__ . '/../Models/Model.php';
require_once __DIR__ . '/../Utils/Helper.php';

class NotificacionService {
    private $db;

    public function __construct() {
        $this->db = new Model();
    }

    public function createNotification($data) {
        try {
            $idNotificacion = Helper::generateUUID();
            $citaId = $data['cita_id'] ?? null;
            $clienteUsuarioId = $data['cliente_usuario_id'] ?? null;
            $tipoCanal = $data['tipo_canal'] ?? 'Email';
            $tipoEvento = $data['tipo_evento'] ?? 'Promocion';
            $destino = trim((string)($data['destino'] ?? ''));
            $mensaje = trim((string)($data['mensaje'] ?? ''));
            $fechaProgramacion = $data['fecha_programacion'] ?? date('Y-m-d H:i:s');
            $fechaEnvio = $data['fecha_envio'] ?? null;
            $estadoEnvio = $data['estado_envio'] ?? 'Pendiente';

            if ($clienteUsuarioId === null || $destino === '' || $mensaje === '') {
                return ['success' => false, 'errors' => ['general' => 'Datos incompletos para crear la notificación']];
            }

            $this->db->runQuery(
                'INSERT INTO notificaciones (id_notificacion, cita_id, cliente_usuario_id, tipo_canal, tipo_evento, destino, mensaje, fecha_programacion, fecha_envio, estado_envio) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                'ssssssssss',
                [
                    $idNotificacion,
                    $citaId,
                    $clienteUsuarioId,
                    $tipoCanal,
                    $tipoEvento,
                    $destino,
                    $mensaje,
                    $fechaProgramacion,
                    $fechaEnvio,
                    $estadoEnvio
                ]
            );

            $notificacion = $this->db->fetchOneQuery(
                'SELECT id_notificacion, cita_id, cliente_usuario_id, tipo_canal, tipo_evento, destino, mensaje, fecha_programacion, fecha_envio, estado_envio FROM notificaciones WHERE id_notificacion = ? LIMIT 1',
                's',
                [$idNotificacion]
            );

            return ['success' => true, 'message' => 'Notificación creada correctamente', 'data' => $notificacion];
        } catch (Exception $e) {
            Logger::error('Error creando notificación: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al crear la notificación']];
        }
    }

    public function getClienteNotificaciones($clienteUsuarioId) {
        try {
            $notificaciones = $this->db->fetchAllQuery(
                'SELECT id_notificacion, cita_id, cliente_usuario_id, tipo_canal, tipo_evento, destino, mensaje, fecha_programacion, fecha_envio, estado_envio
                 FROM notificaciones
                 WHERE cliente_usuario_id = ?
                 ORDER BY COALESCE(fecha_programacion, fecha_envio, NOW()) DESC, id_notificacion DESC',
                's',
                [$clienteUsuarioId]
            );

            return ['success' => true, 'data' => $notificaciones ?? []];
        } catch (Exception $e) {
            Logger::error('Error obteniendo notificaciones del cliente: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener notificaciones']];
        }
    }
}