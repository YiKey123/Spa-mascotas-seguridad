<?php
/**
 * Servicio de Recepción
 * Maneja consultas operativas para citas.
 */

require_once __DIR__ . '/../Models/Model.php';

class ReceptionService {
    private $db;

    public function __construct() {
        $this->db = new Model();
    }

    /**
     * Obtiene el listado real de citas para recepción.
     */
    public function getCitas() {
        try {
            $sql = "SELECT
                        c.id_cita,
                        c.fecha_hora_inicio AS fecha_cita,
                        c.fecha_hora_fin,
                        c.estado,
                        c.observaciones AS notas,
                        u.id_usuario AS cliente_usuario_id,
                        u.nombre_completo AS cliente_nombre,
                        u.email AS cliente_email,
                        u.telefono AS cliente_telefono,
                        cli.id_cliente,
                        m.id_mascota,
                        m.nombre AS mascota_nombre,
                        g.id_groomer,
                        ug.nombre_completo AS groomer_nombre,
                        s.id_servicio,
                        s.nombre_servicio AS servicio_nombre,
                        s.precio_base AS servicio_precio,
                        s.duracion_base_minutos AS servicio_duracion,
                        f.numero_factura,
                        f.estado_factura,
                        p.id_pago AS pago_id,
                        p.estado_pago,
                        p.metodo_pago AS pago_metodo_pago
                    FROM citas c
                    INNER JOIN usuarios u ON u.id_usuario = c.cliente_id
                    LEFT JOIN clientes cli ON cli.usuario_id = u.id_usuario
                    INNER JOIN mascotas m ON m.id_mascota = c.mascota_id
                    LEFT JOIN groomers g ON g.id_groomer = c.groomer_id
                    LEFT JOIN usuarios ug ON ug.id_usuario = g.usuario_id
                    LEFT JOIN servicios s ON s.id_servicio = c.servicio_id
                    LEFT JOIN facturas f ON f.cita_id = c.id_cita AND f.estado_factura = 'Pagada'
                    LEFT JOIN pagos p ON p.numero_factura = f.numero_factura AND p.estado_pago = 'Completado'
                    ORDER BY c.fecha_hora_inicio ASC, c.id_cita ASC";

            $citas = $this->db->fetchAllQuery($sql);

            return [
                'success' => true,
                'data' => $citas
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo citas de recepción: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al obtener citas']
            ];
        }
    }

    /**
     * Obtiene opciones para el formulario de nueva cita.
     */
    public function getFormOptions() {
        try {
            $clientes = $this->db->fetchAllQuery(
                'SELECT id_usuario, nombre_completo, email, telefono FROM usuarios WHERE rol_id = 4 AND activo = 1 ORDER BY nombre_completo ASC'
            );

            $groomers = $this->db->fetchAllQuery(
                "SELECT g.id_groomer, g.usuario_id, u.nombre_completo, u.email
                 FROM groomers g
                 INNER JOIN usuarios u ON u.id_usuario = g.usuario_id
                 WHERE g.activo = 1 AND u.activo = 1
                 ORDER BY u.nombre_completo ASC"
            );

            $servicios = $this->db->fetchAllQuery(
                'SELECT id_servicio, nombre_servicio, duracion_base_minutos, precio_base FROM servicios WHERE activo = 1 ORDER BY nombre_servicio ASC'
            );

            return [
                'success' => true,
                'data' => [
                    'clientes' => $clientes ?? [],
                    'groomers' => $groomers ?? [],
                    'servicios' => $servicios ?? []
                ]
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo opciones para cita: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al cargar opciones de cita']
            ];
        }
    }

    /**
     * Obtiene lista de todos los clientes con cantidad de mascotas.
     */
    public function getAllClientes() {
        try {
            $clientes = $this->db->fetchAllQuery(
                "SELECT
                    u.id_usuario,
                    u.nombre_completo,
                    u.email,
                    u.telefono,
                    COUNT(DISTINCT m.id_mascota) AS cantidad_mascotas
                 FROM usuarios u
                 LEFT JOIN clientes c ON c.usuario_id = u.id_usuario
                 LEFT JOIN mascota_dueno md ON md.usuario_id = u.id_usuario
                 LEFT JOIN mascotas m ON m.id_mascota = md.mascota_id
                 WHERE u.rol_id = 4 AND u.activo = 1
                 GROUP BY u.id_usuario
                 ORDER BY u.nombre_completo ASC",
                '',
                []
            );

            return [
                'success' => true,
                'data' => $clientes ?? []
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo clientes: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al obtener clientes']
            ];
        }
    }

    /**
     * Obtiene mascotas de un cliente por usuario_id.
     */
    public function getMascotasByCliente($clienteUsuarioId) {
        try {
            $mascotas = $this->db->fetchAllQuery(
                "SELECT DISTINCT
                    m.id_mascota,
                    m.nombre,
                    m.especie,
                    m.raza
                 FROM mascotas m
                 LEFT JOIN mascota_dueno md ON md.mascota_id = m.id_mascota
                 WHERE m.propietario_id = ? OR md.usuario_id = ?
                 ORDER BY m.nombre ASC",
                'ss',
                [$clienteUsuarioId, $clienteUsuarioId]
            );

            return [
                'success' => true,
                'data' => $mascotas ?? []
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo mascotas por cliente: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al obtener mascotas']
            ];
        }
    }

    /**
     * Cambia el estado de una cita.
     */
    public function updateCitaEstado($citaId, $nuevoEstado) {
        $estadoNormalizado = trim((string) $nuevoEstado);
        $estadoValido = null;

        if (strcasecmp($estadoNormalizado, 'confirmada') === 0) {
            $estadoValido = 'Confirmada';
        } elseif (strcasecmp($estadoNormalizado, 'cancelada') === 0) {
            $estadoValido = 'Cancelada';
        }

        if ($estadoValido === null) {
            return [
                'success' => false,
                'errors' => ['estado' => 'Estado inválido']
            ];
        }

        try {
            $cita = $this->db->fetchOneQuery(
                'SELECT id_cita, cliente_id, estado FROM citas WHERE id_cita = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$cita) {
                return [
                    'success' => false,
                    'errors' => ['cita' => 'Cita no encontrada']
                ];
            }

            if (strcasecmp((string) $cita['estado'], $estadoValido) === 0) {
                return [
                    'success' => true,
                    'message' => $estadoValido === 'Confirmada' ? 'La cita ya estaba confirmada' : 'La cita ya estaba cancelada'
                ];
            }

            $this->db->runQuery(
                'UPDATE citas SET estado = ? WHERE id_cita = ?',
                'ss',
                [$estadoValido, $citaId]
            );

            if ($estadoValido === 'Confirmada') {
                $this->db->runQuery(
                    'INSERT INTO notificaciones (id_notificacion, cita_id, cliente_usuario_id, tipo_canal, tipo_evento, destino, mensaje, fecha_programacion, fecha_envio, estado_envio) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    'ssssssssss',
                    [
                        Helper::generateUUID(),
                        $citaId,
                        $cita['cliente_id'],
                        'Sistema',
                        'Confirmacion',
                        'Sistema',
                        'Tu cita fue confirmada',
                        date('Y-m-d H:i:s'),
                        null,
                        'Pendiente'
                    ]
                );
            }

            return [
                'success' => true,
                'message' => $estadoValido === 'Confirmada' ? 'Cita confirmada correctamente' : 'Cita cancelada correctamente'
            ];
        } catch (Exception $e) {
            Logger::error('Error actualizando estado de cita: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al actualizar la cita']
            ];
        }
    }

    /**
     * Reprograma una cita.
     */
    public function reprogramarCita($citaId, $nuevaFechaHoraInicio) {
        $fecha = trim((string) $nuevaFechaHoraInicio);
        if ($fecha === '') {
            return [
                'success' => false,
                'errors' => ['fecha_hora_inicio' => 'La nueva fecha y hora es requerida']
            ];
        }

        try {
            $timestamp = strtotime($fecha);
            if ($timestamp === false) {
                return [
                    'success' => false,
                    'errors' => ['fecha_hora_inicio' => 'Formato de fecha inválido']
                ];
            }

            $cita = $this->db->fetchOneQuery(
                'SELECT c.id_cita, c.estado, c.servicio_id, s.duracion_base_minutos FROM citas c LEFT JOIN servicios s ON s.id_servicio = c.servicio_id WHERE c.id_cita = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$cita) {
                return [
                    'success' => false,
                    'errors' => ['cita' => 'Cita no encontrada']
                ];
            }

            $duracionMinutos = (int)($cita['duracion_base_minutos'] ?? 0);
            $nuevaFechaHoraFin = null;
            if ($duracionMinutos > 0) {
                $nuevaFechaHoraFin = date('Y-m-d H:i:s', $timestamp + ($duracionMinutos * 60));
            }

            $this->db->runQuery(
                'UPDATE citas SET fecha_hora_inicio = ?, fecha_hora_fin = ?, estado = ? WHERE id_cita = ?',
                'ssss',
                [
                    date('Y-m-d H:i:s', $timestamp),
                    $nuevaFechaHoraFin,
                    'Agendada',
                    $citaId
                ]
            );

            return [
                'success' => true,
                'message' => 'Cita reprogramada correctamente'
            ];
        } catch (Exception $e) {
            Logger::error('Error reprogramando cita: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al reprogramar la cita']
            ];
        }
    }

    /**
     * Crea una cita desde recepción/administración.
     */
    public function createCita($usuarioId, $data) {
        $clienteId = trim((string)($data['cliente_id'] ?? ''));
        $mascotaId = trim((string)($data['mascota_id'] ?? ''));
        $groomerId = trim((string)($data['groomer_id'] ?? ''));
        $servicioId = trim((string)($data['servicio_id'] ?? ''));
        $fechaHora = trim((string)($data['fecha_hora_inicio'] ?? ''));
        $observaciones = trim((string)($data['observaciones'] ?? ''));

        $errors = [];

        if ($clienteId === '') {
            $errors['cliente_id'] = 'Debes seleccionar un cliente';
        }

        if ($mascotaId === '') {
            $errors['mascota_id'] = 'Debes seleccionar una mascota';
        }

        if ($groomerId === '') {
            $errors['groomer_id'] = 'Debes seleccionar un groomer';
        }

        if ($servicioId === '') {
            $errors['servicio_id'] = 'Debes seleccionar un servicio';
        }

        if ($fechaHora === '') {
            $errors['fecha_hora_inicio'] = 'Debes seleccionar fecha y hora';
        }

        if (!empty($errors)) {
            return [
                'success' => false,
                'errors' => $errors
            ];
        }

        try {
            $cliente = $this->db->fetchOneQuery(
                'SELECT id_usuario FROM usuarios WHERE id_usuario = ? AND rol_id = 4 AND activo = 1 LIMIT 1',
                's',
                [$clienteId]
            );
            if (!$cliente) {
                return ['success' => false, 'errors' => ['cliente_id' => 'Cliente inválido o inactivo']];
            }

            $mascota = $this->db->fetchOneQuery(
                "SELECT DISTINCT m.id_mascota
                 FROM mascotas m
                 LEFT JOIN mascota_dueno md ON md.mascota_id = m.id_mascota
                 WHERE m.id_mascota = ? AND (m.propietario_id = ? OR md.usuario_id = ?)
                 LIMIT 1",
                'sss',
                [$mascotaId, $clienteId, $clienteId]
            );
            if (!$mascota) {
                return ['success' => false, 'errors' => ['mascota_id' => 'La mascota no pertenece al cliente seleccionado']];
            }

            $groomer = $this->db->fetchOneQuery(
                'SELECT g.id_groomer FROM groomers g INNER JOIN usuarios u ON u.id_usuario = g.usuario_id WHERE g.id_groomer = ? AND g.activo = 1 AND u.activo = 1 LIMIT 1',
                's',
                [$groomerId]
            );
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer_id' => 'Groomer inválido o inactivo']];
            }

            $servicio = $this->db->fetchOneQuery(
                'SELECT id_servicio, duracion_base_minutos FROM servicios WHERE id_servicio = ? AND activo = 1 LIMIT 1',
                's',
                [$servicioId]
            );
            if (!$servicio) {
                return ['success' => false, 'errors' => ['servicio_id' => 'Servicio no disponible']];
            }

            $inicio = DateTime::createFromFormat('Y-m-d\TH:i', $fechaHora) ?: DateTime::createFromFormat('Y-m-d H:i:s', $fechaHora) ?: DateTime::createFromFormat('Y-m-d H:i', str_replace('T', ' ', $fechaHora));
            if (!$inicio) {
                return ['success' => false, 'errors' => ['fecha_hora_inicio' => 'Formato de fecha y hora inválido']];
            }

            $duracion = max(1, (int)($servicio['duracion_base_minutos'] ?? 30));
            $fin = clone $inicio;
            $fin->modify('+' . $duracion . ' minutes');

            $diaSemana = (int)$inicio->format('w');
            $horaInicio = $inicio->format('H:i:s');

            $disponibilidad = $this->db->fetchOneQuery(
                'SELECT id_disponibilidad, capacidad_maxima FROM disponibilidad_groomer WHERE groomer_id = ? AND activo = 1 AND dia_semana = ? AND hora_inicio <= ? AND hora_fin > ? LIMIT 1',
                'siss',
                [$groomerId, $diaSemana, $horaInicio, $horaInicio]
            );

            if (!$disponibilidad) {
                return ['success' => false, 'errors' => ['fecha_hora_inicio' => 'La franja seleccionada no está disponible para el groomer']];
            }

            $capacidadMaxima = max(1, (int)($disponibilidad['capacidad_maxima'] ?? 1));
            $fechaSolo = $inicio->format('Y-m-d');
            $citasActivas = $this->db->fetchOneQuery(
                "SELECT COUNT(*) AS total FROM citas WHERE groomer_id = ? AND DATE(fecha_hora_inicio) = ? AND estado NOT IN ('Cancelada', 'No Asistio')",
                'ss',
                [$groomerId, $fechaSolo]
            );

            if ((int)($citasActivas['total'] ?? 0) >= $capacidadMaxima) {
                return ['success' => false, 'errors' => ['general' => 'El groomer no tiene disponibilidad para esa fecha']];
            }

            $inicioSql = $inicio->format('Y-m-d H:i:s');
            $finSql = $fin->format('Y-m-d H:i:s');
            $overlap = $this->db->fetchOneQuery(
                "SELECT id_cita FROM citas WHERE groomer_id = ? AND estado NOT IN ('Cancelada', 'No Asistio') AND fecha_hora_inicio < ? AND COALESCE(fecha_hora_fin, DATE_ADD(fecha_hora_inicio, INTERVAL 30 MINUTE)) > ? LIMIT 1",
                'sss',
                [$groomerId, $finSql, $inicioSql]
            );

            if ($overlap) {
                return ['success' => false, 'errors' => ['fecha_hora_inicio' => 'La franja seleccionada ya no está disponible']];
            }

            $idCita = Helper::generateUUID();
            $this->db->runQuery(
                'INSERT INTO citas (id_cita, cliente_id, mascota_id, groomer_id, servicio_id, creado_por_usuario_id, fecha_hora_inicio, fecha_hora_fin, estado, observaciones) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                'ssssssssss',
                [
                    $idCita,
                    $clienteId,
                    $mascotaId,
                    $groomerId,
                    $servicioId,
                    $usuarioId,
                    $inicioSql,
                    $finSql,
                    'Confirmada',
                    $observaciones !== '' ? $observaciones : null
                ]
            );

            return [
                'success' => true,
                'message' => 'Cita creada correctamente',
                'data' => [
                    'id_cita' => $idCita,
                    'estado' => 'Confirmada'
                ]
            ];
        } catch (Exception $e) {
            Logger::error('Error creando cita de recepción: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al crear la cita']];
        }
    }

    /**
     * Registra un pago y genera venta/factura/pago relacionados.
     */
    public function createPago($usuarioId, $data) {
        $citaId = trim((string)($data['cita_id'] ?? ''));
        $monto = (float)($data['monto'] ?? 0);
        $metodoPago = trim((string)($data['metodo_pago'] ?? ''));
        $referencia = trim((string)($data['referencia_transaccion'] ?? ''));

        $errors = [];

        if ($citaId === '') {
            $errors['cita_id'] = 'Debes seleccionar una cita';
        }
        if ($monto <= 0) {
            $errors['monto'] = 'El monto debe ser mayor que cero';
        }
        if (!in_array($metodoPago, ['Efectivo', 'QR', 'Transferencia'], true)) {
            $errors['metodo_pago'] = 'Método de pago inválido';
        }
        if (in_array($metodoPago, ['QR', 'Transferencia'], true) && $referencia === '') {
            $errors['referencia_transaccion'] = 'La referencia es requerida para QR o Transferencia';
        }

        if (!empty($errors)) {
            return ['success' => false, 'errors' => $errors];
        }

        try {
            $cita = $this->db->fetchOneQuery(
                "SELECT c.id_cita, c.cliente_id, c.estado, u.id_usuario AS cliente_usuario_id
                 FROM citas c
                 INNER JOIN usuarios u ON u.id_usuario = c.cliente_id
                 WHERE c.id_cita = ? LIMIT 1",
                's',
                [$citaId]
            );

            if (!$cita) {
                return ['success' => false, 'errors' => ['cita_id' => 'Cita no encontrada']];
            }

            $estadoCita = strtolower(trim((string)($cita['estado'] ?? '')));
            if (!in_array($estadoCita, ['confirmada', 'completada'], true)) {
                return ['success' => false, 'errors' => ['estado' => 'Solo se puede registrar pago en citas confirmadas o completadas']];
            }

            $pagoExistente = $this->db->fetchOneQuery(
                "SELECT p.id_pago, f.numero_factura
                 FROM facturas f
                 LEFT JOIN pagos p ON p.numero_factura = f.numero_factura AND p.estado_pago = 'Completado'
                 WHERE f.cita_id = ? AND f.estado_factura = 'Pagada'
                 LIMIT 1",
                's',
                [$citaId]
            );

            if ($pagoExistente) {
                return ['success' => false, 'errors' => ['pago' => 'Esta cita ya tiene un pago registrado']];
            }

            $existingFactura = $this->db->fetchOneQuery(
                'SELECT MAX(numero_factura) AS max_numero FROM facturas LIMIT 1'
            );
            $numeroFactura = ((int)($existingFactura['max_numero'] ?? 0)) + 1;
            $idVenta = Helper::generateUUID();
            $idFactura = Helper::generateUUID();
            $idPago = Helper::generateUUID();
            $fecha = date('Y-m-d H:i:s');

            $this->db->beginTransaction();

            $this->db->runQuery(
                'INSERT INTO ventas (id_venta, cliente_id, cita_id, pedido_id, total, metodo_pago, fecha_venta) VALUES (?, ?, ?, NULL, ?, ?, ?)',
                'sssdss',
                [$idVenta, $cita['cliente_id'], $citaId, $monto, $metodoPago, $fecha]
            );

            $this->db->runQuery(
                'INSERT INTO facturas (numero_factura, id_factura, cliente_usuario_id, cita_id, pedido_id, fecha_emision, subtotal, impuesto, total, estado_factura, metodo_pago) VALUES (?, ?, ?, ?, NULL, ?, ?, 0.00, ?, ?, ?)',
                'issssddss',
                [
                    $numeroFactura,
                    $idFactura,
                    $cita['cliente_usuario_id'],
                    $citaId,
                    $fecha,
                    $monto,
                    $monto,
                    'Pagada',
                    $metodoPago
                ]
            );

            $this->db->runQuery(
                'INSERT INTO pagos (id_pago, numero_factura, monto, referencia_transaccion, estado_pago, metodo_pago, fecha_pago) VALUES (?, ?, ?, ?, ?, ?, ?)',
                'sidssss',
                [
                    $idPago,
                    $numeroFactura,
                    $monto,
                    $referencia !== '' ? $referencia : null,
                    'Completado',
                    $metodoPago,
                    $fecha
                ]
            );

            $this->db->runQuery(
                'INSERT INTO notificaciones (id_notificacion, cita_id, cliente_usuario_id, tipo_canal, tipo_evento, destino, mensaje, fecha_programacion, fecha_envio, estado_envio) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                'ssssssssss',
                [
                    Helper::generateUUID(),
                    $citaId,
                    $cita['cliente_usuario_id'],
                    'Sistema',
                    'Confirmacion',
                    'Sistema',
                    'Tu pago fue registrado',
                    date('Y-m-d H:i:s'),
                    null,
                    'Pendiente'
                ]
            );

            $this->db->commit();

            return [
                'success' => true,
                'message' => 'Pago registrado correctamente',
                'data' => [
                    'id_venta' => $idVenta,
                    'id_factura' => $idFactura,
                    'numero_factura' => $numeroFactura,
                    'id_pago' => $idPago
                ]
            ];
        } catch (Exception $e) {
            if (method_exists($this->db, 'rollback')) {
                $this->db->rollback();
            }
            Logger::error('Error registrando pago de recepción: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al registrar el pago']];
        }
    }
}