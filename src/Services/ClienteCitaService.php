<?php
/**
 * Servicio de citas para clientes.
 */

require_once __DIR__ . '/../Models/Model.php';

class ClienteCitaService {
    private $db;

    public function __construct() {
        $this->db = new Model();
    }

    /**
     * Obtiene opciones necesarias para el formulario de solicitud de cita.
     */
    public function getFormOptions($usuarioId) {
        try {
            $mascotasSql = "SELECT DISTINCT
                                m.id_mascota,
                                m.nombre,
                                m.especie,
                                m.raza,
                                m.tamano,
                                m.temperamento
                            FROM mascotas m
                            LEFT JOIN mascota_dueno md ON md.mascota_id = m.id_mascota
                            WHERE m.propietario_id = ? OR md.usuario_id = ?
                            ORDER BY m.nombre ASC";
            $mascotas = $this->db->fetchAllQuery($mascotasSql, 'ss', [$usuarioId, $usuarioId]);

            $serviciosSql = "SELECT
                                s.id_servicio,
                                s.nombre_servicio,
                                s.duracion_base_minutos,
                                s.precio_base
                            FROM servicios s
                            WHERE s.activo = 1
                            ORDER BY s.nombre_servicio ASC";
            $servicios = $this->db->fetchAllQuery($serviciosSql);

            $groomersSql = "SELECT
                                g.id_groomer,
                                u.nombre_completo
                            FROM groomers g
                            INNER JOIN usuarios u ON u.id_usuario = g.usuario_id
                            WHERE g.activo = 1 AND u.activo = 1
                            ORDER BY u.nombre_completo ASC";
            $groomers = $this->db->fetchAllQuery($groomersSql);

            $disponibilidadSql = "SELECT
                                      d.id_disponibilidad,
                                      d.groomer_id,
                                      d.dia_semana,
                                      d.hora_inicio,
                                      d.hora_fin,
                                      d.buffer_minutos,
                                      d.activo
                                  FROM disponibilidad_groomer d
                                  INNER JOIN groomers g ON g.id_groomer = d.groomer_id
                                  INNER JOIN usuarios u ON u.id_usuario = g.usuario_id
                                  WHERE d.activo = 1 AND g.activo = 1 AND u.activo = 1
                                  ORDER BY d.dia_semana ASC, d.hora_inicio ASC";
            $disponibilidad = $this->db->fetchAllQuery($disponibilidadSql);

            return [
                'success' => true,
                'data' => [
                    'mascotas' => $mascotas,
                    'servicios' => $servicios,
                    'groomers' => $groomers,
                    'disponibilidad' => $disponibilidad
                ]
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo opciones del formulario de cita: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al cargar datos del formulario']
            ];
        }
    }

    /**
     * Crea una cita del cliente autenticado en estado pendiente (visible como En revisión).
     */
    public function createCita($usuarioId, $data) {
        $mascotaId = trim((string)($data['mascota_id'] ?? ''));
        $servicioId = trim((string)($data['servicio_id'] ?? ''));
        $groomerId = trim((string)($data['groomer_id'] ?? ''));
        $fecha = trim((string)($data['fecha'] ?? ''));
        $franja = trim((string)($data['franja_horaria'] ?? ''));
        $observaciones = trim((string)($data['observaciones'] ?? ''));

        $errors = [];

        if ($mascotaId === '') {
            $errors['mascota_id'] = 'Debes seleccionar una mascota';
        }

        if ($servicioId === '') {
            $errors['servicio_id'] = 'Debes seleccionar un servicio';
        }

        if ($fecha === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
            $errors['fecha'] = 'Debes seleccionar una fecha válida';
        }

        if ($franja === '' || !preg_match('/^\d{2}:\d{2}$/', $franja)) {
            $errors['franja_horaria'] = 'Debes seleccionar una franja horaria válida';
        }

        if (!empty($errors)) {
            return [
                'success' => false,
                'errors' => $errors
            ];
        }

        try {
            $cliente = $this->db->fetchOneQuery(
                'SELECT id_cliente FROM clientes WHERE usuario_id = ? LIMIT 1',
                's',
                [$usuarioId]
            );

            if (!$cliente) {
                return [
                    'success' => false,
                    'errors' => ['cliente' => 'No se encontró el perfil de cliente']
                ];
            }

            $mascota = $this->db->fetchOneQuery(
                "SELECT DISTINCT m.id_mascota, m.tamano, m.temperamento
                 FROM mascotas m
                 LEFT JOIN mascota_dueno md ON md.mascota_id = m.id_mascota
                 WHERE m.id_mascota = ?
                   AND (m.propietario_id = ? OR md.usuario_id = ?)
                 LIMIT 1",
                'sss',
                [$mascotaId, $usuarioId, $usuarioId]
            );

            if (!$mascota) {
                return [
                    'success' => false,
                    'errors' => ['mascota_id' => 'La mascota seleccionada no pertenece al cliente autenticado']
                ];
            }

            $servicio = $this->db->fetchOneQuery(
                'SELECT id_servicio, duracion_base_minutos FROM servicios WHERE id_servicio = ? AND activo = 1 LIMIT 1',
                's',
                [$servicioId]
            );

            if (!$servicio) {
                return [
                    'success' => false,
                    'errors' => ['servicio_id' => 'Servicio no disponible']
                ];
            }

            $inicio = DateTime::createFromFormat('Y-m-d H:i', $fecha . ' ' . $franja);
            if (!$inicio) {
                return [
                    'success' => false,
                    'errors' => ['fecha' => 'No se pudo interpretar fecha y hora de la cita']
                ];
            }

            $factores = ['Pequeño' => 1.0, 'Mediano' => 1.10, 'Grande' => 1.15, 'Gigante' => 1.30];
            $factor = $factores[$mascota['tamano'] ?? ''] ?? 1.0;
            if (($mascota['temperamento'] ?? '') === 'Agresivo') {
                $factor += 0.20;
            }
            if (($mascota['temperamento'] ?? '') === 'Nervioso') {
                $factor += 0.10;
            }

            $duracion = max(1, round((int)($servicio['duracion_base_minutos'] ?? 30) * $factor));
            $fin = clone $inicio;
            $fin->modify('+' . $duracion . ' minutes');

            $diaSemana = (int)$inicio->format('w');
            $horaInicio = $inicio->format('H:i:s');

            if ($groomerId === '') {
                $autoGroomer = $this->db->fetchOneQuery(
                    "SELECT d.groomer_id
                     FROM disponibilidad_groomer d
                     INNER JOIN groomers g ON g.id_groomer = d.groomer_id
                     INNER JOIN usuarios u ON u.id_usuario = g.usuario_id
                     WHERE d.activo = 1
                       AND g.activo = 1
                       AND u.activo = 1
                       AND d.dia_semana = ?
                       AND d.hora_inicio <= ?
                       AND d.hora_fin > ?
                     ORDER BY d.hora_inicio ASC
                     LIMIT 1",
                    'iss',
                    [$diaSemana, $horaInicio, $horaInicio]
                );

                if (!$autoGroomer) {
                    return [
                        'success' => false,
                        'errors' => ['groomer_id' => 'No hay groomers disponibles para la fecha y franja seleccionadas']
                    ];
                }

                $groomerId = $autoGroomer['groomer_id'];
            }

            $groomer = $this->db->fetchOneQuery(
                'SELECT g.id_groomer FROM groomers g INNER JOIN usuarios u ON u.id_usuario = g.usuario_id WHERE g.id_groomer = ? AND g.activo = 1 AND u.activo = 1 LIMIT 1',
                's',
                [$groomerId]
            );

            if (!$groomer) {
                return [
                    'success' => false,
                    'errors' => ['groomer_id' => 'Groomer inválido o inactivo']
                ];
            }

            $disponibilidad = $this->db->fetchOneQuery(
                'SELECT id_disponibilidad, capacidad_maxima FROM disponibilidad_groomer WHERE groomer_id = ? AND activo = 1 AND dia_semana = ? AND hora_inicio <= ? AND hora_fin > ? LIMIT 1',
                'siss',
                [$groomerId, $diaSemana, $horaInicio, $horaInicio]
            );

            if (!$disponibilidad) {
                return [
                    'success' => false,
                    'errors' => ['franja_horaria' => 'La franja seleccionada no está disponible para el groomer']
                ];
            }

            $capacidadMaxima = max(1, (int)($disponibilidad['capacidad_maxima'] ?? 1));
            $citasActivas = $this->db->fetchOneQuery(
                "SELECT COUNT(*) AS total
                 FROM citas
                 WHERE groomer_id = ?
                   AND DATE(fecha_hora_inicio) = ?
                   AND estado NOT IN ('Cancelada', 'No Asistio')",
                'ss',
                [$groomerId, $fecha]
            );

            $totalCitasActivas = (int)($citasActivas['total'] ?? 0);
            if ($totalCitasActivas >= $capacidadMaxima) {
                return [
                    'success' => false,
                    'errors' => ['general' => 'El groomer no tiene disponibilidad para esa fecha']
                ];
            }

            $inicioSql = $inicio->format('Y-m-d H:i:s');
            $finSql = $fin->format('Y-m-d H:i:s');

                        $overlap = $this->db->fetchOneQuery(
                                "SELECT COUNT(*) AS total
                                 FROM citas
                                 WHERE groomer_id = ?
                                     AND estado NOT IN ('Cancelada', 'No Asistio')
                                     AND fecha_hora_inicio < ?
                                     AND COALESCE(fecha_hora_fin, DATE_ADD(fecha_hora_inicio, INTERVAL 30 MINUTE)) > ?",
                                'sss',
                                [$groomerId, $finSql, $inicioSql]
                        );

            if ((int)($overlap['total'] ?? 0) > 0) {
                return [
                    'success' => false,
                    'errors' => ['franja_horaria' => 'El groomer ya tiene una cita en ese horario, elige otra franja']
                ];
            }

            $idCita = Helper::generateUUID();
            $this->db->runQuery(
                'INSERT INTO citas (id_cita, cliente_id, mascota_id, groomer_id, servicio_id, creado_por_usuario_id, fecha_hora_inicio, fecha_hora_fin, estado, observaciones) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                'ssssssssss',
                [
                    $idCita,
                    $usuarioId,
                    $mascotaId,
                    $groomerId,
                    $servicioId,
                    $usuarioId,
                    $inicioSql,
                    $finSql,
                    'Pendiente',
                    $observaciones !== '' ? $observaciones : null
                ]
            );

            return [
                'success' => true,
                'message' => 'Solicitud enviada. Tu cita quedó en En revisión.',
                'data' => [
                    'id_cita' => $idCita,
                    'estado' => 'Pendiente',
                    'estado_label' => 'En revisión'
                ]
            ];
        } catch (Exception $e) {
            Logger::error('Error creando cita del cliente: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al crear la cita']
            ];
        }
    }

    /**
     * Obtiene las citas del cliente autenticado.
     */
    public function getMisCitas($usuarioId) {
        try {
            $sql = "SELECT
                        c.id_cita,
                        c.fecha_hora_inicio,
                        c.fecha_hora_fin,
                        c.estado,
                        c.observaciones,
                        m.nombre AS mascota_nombre,
                        s.nombre_servicio AS servicio_nombre,
                        u.nombre_completo AS groomer_nombre
                    FROM citas c
                    INNER JOIN mascotas m ON m.id_mascota = c.mascota_id
                    LEFT JOIN servicios s ON s.id_servicio = c.servicio_id
                    LEFT JOIN groomers g ON g.id_groomer = c.groomer_id
                    LEFT JOIN usuarios u ON u.id_usuario = g.usuario_id
                    WHERE c.cliente_id = ?
                    ORDER BY c.fecha_hora_inicio DESC, c.id_cita DESC";

            $rows = $this->db->fetchAllQuery($sql, 's', [$usuarioId]);
            $rows = array_map(function ($row) {
                $estadoRaw = (string)($row['estado'] ?? '');
                $row['estado_label'] = strcasecmp($estadoRaw, 'Pendiente') === 0 ? 'En revisión' : $estadoRaw;
                return $row;
            }, $rows);

            return [
                'success' => true,
                'data' => $rows
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo citas del cliente: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al obtener citas del cliente']
            ];
        }
    }

    /**
     * Cancela una cita del cliente autenticado.
     */
    public function cancelarCita($usuarioId, $citaId, $motivo) {
        $citaId = trim((string)$citaId);
        $motivo = trim((string)$motivo);

        $errors = [];

        if ($citaId === '') {
            $errors['cita_id'] = 'Cita inválida';
        }

        if ($motivo === '') {
            $errors['motivo'] = 'Debes indicar un motivo de cancelación';
        }

        if (!empty($errors)) {
            return [
                'success' => false,
                'errors' => $errors
            ];
        }

        try {
            $cliente = $this->db->fetchOneQuery(
                'SELECT id_cliente FROM clientes WHERE usuario_id = ? LIMIT 1',
                's',
                [$usuarioId]
            );

            if (!$cliente) {
                return [
                    'success' => false,
                    'errors' => ['cliente' => 'No se encontró el perfil de cliente']
                ];
            }

            $cita = $this->db->fetchOneQuery(
                'SELECT id_cita, cliente_id, estado, observaciones FROM citas WHERE id_cita = ? AND cliente_id = ? LIMIT 1',
                'ss',
                [$citaId, $usuarioId]
            );

            if (!$cita) {
                return [
                    'success' => false,
                    'errors' => ['cita_id' => 'No puedes cancelar una cita que no te pertenece']
                ];
            }

            $estadoActual = strtolower(trim((string)($cita['estado'] ?? '')));
            if (!in_array($estadoActual, ['pendiente', 'confirmada'], true)) {
                return [
                    'success' => false,
                    'errors' => ['estado' => 'Solo puedes cancelar citas en revisión o confirmadas']
                ];
            }

            $observacionesPrevias = trim((string)($cita['observaciones'] ?? ''));
            $observacionesCancelacion = 'Cancelación por el cliente: ' . $motivo;
            $nuevasObservaciones = $observacionesPrevias !== ''
                ? $observacionesPrevias . "\n" . $observacionesCancelacion
                : $observacionesCancelacion;

            $this->db->runQuery(
                'UPDATE citas SET estado = ?, observaciones = ? WHERE id_cita = ? AND cliente_id = ?',
                'ssss',
                ['Cancelada', $nuevasObservaciones, $citaId, $usuarioId]
            );

            return [
                'success' => true,
                'message' => 'Tu cita fue anulada correctamente.'
            ];
        } catch (Exception $e) {
            Logger::error('Error cancelando cita del cliente: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al cancelar la cita']
            ];
        }
    }
}
