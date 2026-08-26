<?php
/**
 * Servicio de Horarios
 * Maneja disponibilidad semanal y bloqueos de agenda.
 */

require_once __DIR__ . '/../Models/Model.php';

class HorariosService {
    private $db;

    public function __construct() {
        $this->db = new Model();
    }

    /**
     * Obtiene la disponibilidad semanal por groomer.
     */
    public function getDisponibilidad() {
        try {
            $sql = "SELECT
                        d.id_disponibilidad,
                        d.groomer_id,
                        d.dia_semana,
                        d.hora_inicio,
                        d.hora_fin,
                        d.descanso_json,
                        d.buffer_minutos,
                        d.capacidad_maxima,
                        d.activo,
                        u.nombre_completo AS groomer_nombre,
                        u.email AS groomer_email
                    FROM disponibilidad_groomer d
                    LEFT JOIN groomers g ON g.id_groomer = d.groomer_id
                    LEFT JOIN usuarios u ON u.id_usuario = g.usuario_id
                    ORDER BY u.nombre_completo ASC, d.dia_semana ASC, d.hora_inicio ASC";

            $rows = $this->db->fetchAllQuery($sql);

            return [
                'success' => true,
                'data' => $rows
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo disponibilidad de horarios: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al obtener disponibilidad']
            ];
        }
    }

    /**
     * Obtiene groomers activos para los dropdowns.
     */
    public function getGroomers() {
        try {
            $sql = "SELECT
                        g.id_groomer,
                        g.usuario_id,
                        u.nombre_completo,
                        u.email,
                        g.activo
                    FROM groomers g
                    INNER JOIN usuarios u ON u.id_usuario = g.usuario_id
                    WHERE g.activo = 1 AND u.activo = 1
                    ORDER BY u.nombre_completo ASC";

            $rows = $this->db->fetchAllQuery($sql);

            return [
                'success' => true,
                'data' => $rows
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo groomers para horarios: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al obtener groomers']
            ];
        }
    }

    /**
     * Crea una disponibilidad semanal para un groomer.
     */
    public function createDisponibilidad($data) {
        $groomerId = trim((string)($data['groomer_id'] ?? ''));
        $diaSemana = isset($data['dia_semana']) ? (int) $data['dia_semana'] : null;
        $horaInicio = trim((string)($data['hora_inicio'] ?? ''));
        $horaFin = trim((string)($data['hora_fin'] ?? ''));
        $bufferMinutos = isset($data['buffer_minutos']) ? (int) $data['buffer_minutos'] : 15;
        $capacidadMaxima = isset($data['capacidad_maxima']) ? (int) $data['capacidad_maxima'] : 8;

        $errors = [];

        if ($groomerId === '') {
            $errors['groomer_id'] = 'Debe seleccionar un groomer';
        }

        if ($diaSemana === null || $diaSemana < 0 || $diaSemana > 6) {
            $errors['dia_semana'] = 'Debe seleccionar un día válido';
        }

        if ($horaInicio === '') {
            $errors['hora_inicio'] = 'La hora de inicio es requerida';
        }

        if ($horaFin === '') {
            $errors['hora_fin'] = 'La hora de fin es requerida';
        }

        if ($bufferMinutos < 0) {
            $errors['buffer_minutos'] = 'El buffer no puede ser negativo';
        }

        if ($capacidadMaxima < 1) {
            $errors['capacidad_maxima'] = 'La capacidad máxima debe ser al menos 1';
        }

        if ($horaInicio !== '' && $horaFin !== '' && strtotime($horaFin) <= strtotime($horaInicio)) {
            $errors['hora_fin'] = 'La hora de fin debe ser mayor que la hora de inicio';
        }

        if (!empty($errors)) {
            return [
                'success' => false,
                'errors' => $errors
            ];
        }

        try {
            $groomer = $this->db->fetchOneQuery(
                'SELECT id_groomer FROM groomers WHERE id_groomer = ? AND activo = 1 LIMIT 1',
                's',
                [$groomerId]
            );

            if (!$groomer) {
                return [
                    'success' => false,
                    'errors' => ['groomer_id' => 'Groomer no encontrado o inactivo']
                ];
            }

            $duplicate = $this->db->fetchOneQuery(
                'SELECT id_disponibilidad FROM disponibilidad_groomer WHERE groomer_id = ? AND dia_semana = ? LIMIT 1',
                'si',
                [$groomerId, $diaSemana]
            );

            if ($duplicate) {
                return [
                    'success' => false,
                    'errors' => ['dia_semana' => 'Ya existe un horario para ese groomer en ese día']
                ];
            }

            $idDisponibilidad = Helper::generateUUID();
            $this->db->runQuery(
                'INSERT INTO disponibilidad_groomer (id_disponibilidad, groomer_id, dia_semana, hora_inicio, hora_fin, buffer_minutos, capacidad_maxima, activo) VALUES (?, ?, ?, ?, ?, ?, ?, 1)',
                'ssissii',
                [$idDisponibilidad, $groomerId, $diaSemana, $horaInicio, $horaFin, $bufferMinutos, $capacidadMaxima]
            );

            return [
                'success' => true,
                'message' => 'Horario creado correctamente',
                'data' => [
                    'id_disponibilidad' => $idDisponibilidad
                ]
            ];
        } catch (Exception $e) {
            Logger::error('Error creando disponibilidad de horarios: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al crear horario']
            ];
        }
    }

    /**
     * Actualiza un horario de disponibilidad.
     */
    public function updateDisponibilidad($idDisponibilidad, $data) {
        $horaInicio = trim((string)($data['hora_inicio'] ?? ''));
        $horaFin = trim((string)($data['hora_fin'] ?? ''));
        $bufferMinutos = isset($data['buffer_minutos']) ? (int) $data['buffer_minutos'] : null;
        $capacidadMaxima = isset($data['capacidad_maxima']) ? (int) $data['capacidad_maxima'] : null;
        $activo = isset($data['activo']) ? (int) (bool) $data['activo'] : null;

        $errors = [];
        if ($horaInicio === '') {
            $errors['hora_inicio'] = 'La hora de inicio es requerida';
        }
        if ($horaFin === '') {
            $errors['hora_fin'] = 'La hora de fin es requerida';
        }
        if ($bufferMinutos !== null && $bufferMinutos < 0) {
            $errors['buffer_minutos'] = 'El buffer no puede ser negativo';
        }
        if ($capacidadMaxima !== null && $capacidadMaxima < 1) {
            $errors['capacidad_maxima'] = 'La capacidad máxima debe ser al menos 1';
        }

        if (!empty($errors)) {
            return [
                'success' => false,
                'errors' => $errors
            ];
        }

        try {
            $existing = $this->db->fetchOneQuery(
                'SELECT id_disponibilidad FROM disponibilidad_groomer WHERE id_disponibilidad = ? LIMIT 1',
                's',
                [$idDisponibilidad]
            );

            if (!$existing) {
                return [
                    'success' => false,
                    'errors' => ['disponibilidad' => 'Horario no encontrado']
                ];
            }

            $sql = 'UPDATE disponibilidad_groomer SET hora_inicio = ?, hora_fin = ?, buffer_minutos = ?, capacidad_maxima = ?, activo = ? WHERE id_disponibilidad = ?';
            $this->db->runQuery($sql, 'ssiiis', [
                $horaInicio,
                $horaFin,
                $bufferMinutos ?? 15,
                $capacidadMaxima ?? 8,
                $activo ?? 1,
                $idDisponibilidad
            ]);

            return [
                'success' => true,
                'message' => 'Horario actualizado correctamente'
            ];
        } catch (Exception $e) {
            Logger::error('Error actualizando disponibilidad: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al actualizar horario']
            ];
        }
    }

    /**
     * Obtiene bloqueos de agenda.
     */
    public function getBloqueos() {
        try {
            $sql = "SELECT
                        b.id_bloqueo,
                        b.groomer_id,
                        b.tipo_bloqueo,
                        b.fecha_inicio,
                        b.fecha_fin,
                        b.motivo,
                        u.nombre_completo AS groomer_nombre,
                        u.email AS groomer_email
                    FROM bloqueos_agenda b
                    LEFT JOIN groomers g ON g.id_groomer = b.groomer_id
                    LEFT JOIN usuarios u ON u.id_usuario = g.usuario_id
                    ORDER BY b.fecha_inicio DESC, b.id_bloqueo DESC";

            $rows = $this->db->fetchAllQuery($sql);

            return [
                'success' => true,
                'data' => $rows
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo bloqueos de agenda: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al obtener bloqueos']
            ];
        }
    }

    /**
     * Crea un bloqueo de agenda.
     */
    public function createBloqueo($data) {
        $tipo = trim((string)($data['tipo_bloqueo'] ?? ''));
        $fechaInicio = trim((string)($data['fecha_inicio'] ?? ''));
        $fechaFin = trim((string)($data['fecha_fin'] ?? ''));
        $motivo = trim((string)($data['motivo'] ?? ''));
        $groomerIdRaw = trim((string)($data['groomer_id'] ?? ''));
        $groomerId = $groomerIdRaw === '' ? null : $groomerIdRaw;

        $tiposPermitidos = ['Feriado', 'Vacaciones', 'Mantenimiento', 'Ausencia'];
        $errors = [];

        if ($tipo === '' || !in_array($tipo, $tiposPermitidos, true)) {
            $errors['tipo_bloqueo'] = 'Tipo de bloqueo inválido';
        }

        if ($fechaInicio === '') {
            $errors['fecha_inicio'] = 'La fecha de inicio es requerida';
        }

        if ($fechaFin === '') {
            $errors['fecha_fin'] = 'La fecha de fin es requerida';
        }

        if ($motivo === '') {
            $errors['motivo'] = 'El motivo es requerido';
        }

        if ($fechaInicio !== '' && $fechaFin !== '') {
            $inicioTs = strtotime($fechaInicio);
            $finTs = strtotime($fechaFin);
            if ($inicioTs === false || $finTs === false) {
                $errors['fechas'] = 'Formato de fecha inválido';
            } elseif ($finTs < $inicioTs) {
                $errors['fecha_fin'] = 'La fecha de fin debe ser mayor o igual a la fecha de inicio';
            }
        }

        if (!empty($errors)) {
            return [
                'success' => false,
                'errors' => $errors
            ];
        }

        try {
            $idBloqueo = Helper::generateUUID();

            $this->db->runQuery(
                'INSERT INTO bloqueos_agenda (id_bloqueo, groomer_id, tipo_bloqueo, fecha_inicio, fecha_fin, motivo) VALUES (?, ?, ?, ?, ?, ?)',
                'ssssss',
                [$idBloqueo, $groomerId, $tipo, $fechaInicio, $fechaFin, $motivo]
            );

            return [
                'success' => true,
                'message' => 'Bloqueo creado correctamente',
                'data' => [
                    'id_bloqueo' => $idBloqueo
                ]
            ];
        } catch (Exception $e) {
            Logger::error('Error creando bloqueo de agenda: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al crear bloqueo']
            ];
        }
    }
}
