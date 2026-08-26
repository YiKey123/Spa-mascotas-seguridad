<?php
/**
 * Servicio para operaciones del Groomer
 * Gestiona citas asignadas, fichas técnicas, checklist, fotos e insumos
 */

require_once __DIR__ . '/../Models/Model.php';
require_once __DIR__ . '/NotificacionService.php';

class GroomerService {
    private $db;

    public function __construct() {
        $this->db = new Model();
    }

    private function getGroomerByUserId($groomerUserId) {
        return $this->db->fetchOneQuery(
            'SELECT id_groomer FROM groomers WHERE usuario_id = ? AND activo = 1 LIMIT 1',
            's',
            [$groomerUserId]
        );
    }

    private function getCitaForGroomer($citaId, $groomerId) {
        return $this->db->fetchOneQuery(
            'SELECT id_cita, groomer_id, servicio_id FROM citas WHERE id_cita = ? LIMIT 1',
            's',
            [$citaId]
        );
    }

    /**
     * Obtiene las citas asignadas al groomer autenticado
     */
    public function getCitasDelGroomer($groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);

            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'No se encontró perfil de groomer']];
            }

            $sql = "SELECT
                        c.id_cita,
                        c.fecha_hora_inicio,
                        c.fecha_hora_fin,
                        c.estado,
                        c.observaciones,
                        m.id_mascota,
                        m.nombre AS mascota_nombre,
                        m.especie AS mascota_especie,
                        m.raza AS mascota_raza,
                        s.id_servicio,
                        s.nombre_servicio AS servicio_nombre,
                        s.duracion_base_minutos AS servicio_duracion,
                        u.id_usuario AS cliente_usuario_id,
                        u.nombre_completo AS cliente_nombre,
                        u.telefono AS cliente_telefono,
                        fg.id_ficha,
                        fg.estado_ingreso,
                        fg.estado_final,
                        fg.comentarios_post_servicio,
                        fg.notas_internas
                    FROM citas c
                    INNER JOIN mascotas m ON m.id_mascota = c.mascota_id
                    LEFT JOIN servicios s ON s.id_servicio = c.servicio_id
                    INNER JOIN usuarios u ON u.id_usuario = c.cliente_id
                    LEFT JOIN fichas_grooming fg ON fg.cita_id = c.id_cita
                    WHERE c.groomer_id = ?
                      AND c.estado NOT IN ('Cancelada')
                    ORDER BY c.fecha_hora_inicio DESC";

            $citas = $this->db->fetchAllQuery($sql, 's', [$groomer['id_groomer']]);

            return ['success' => true, 'data' => $citas ?? []];
        } catch (Exception $e) {
            Logger::error('Error obteniendo citas del groomer: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener citas']];
        }
    }

    /**
     * Obtiene la ficha técnica de una cita
     */
    public function getFichaTecnica($citaId, $groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $cita = $this->db->fetchOneQuery(
                'SELECT id_cita, groomer_id, mascota_id, servicio_id, cliente_id FROM citas WHERE id_cita = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$cita) {
                return ['success' => false, 'errors' => ['cita' => 'Cita no encontrada']];
            }

            if ($cita['groomer_id'] !== $groomer['id_groomer']) {
                return ['success' => false, 'errors' => ['authorization' => 'No tienes permiso para acceder a esta cita']];
            }

            $ficha = $this->db->fetchOneQuery(
                'SELECT fg.*, c.id_cita, c.fecha_hora_inicio, c.estado AS cita_estado, m.nombre AS mascota_nombre, s.nombre_servicio, u.nombre_completo AS cliente_nombre
                 FROM fichas_grooming fg
                 INNER JOIN citas c ON c.id_cita = fg.cita_id
                 INNER JOIN mascotas m ON m.id_mascota = c.mascota_id
                 LEFT JOIN servicios s ON s.id_servicio = c.servicio_id
                 INNER JOIN usuarios u ON u.id_usuario = c.cliente_id
                 WHERE fg.cita_id = ? LIMIT 1',
                's',
                [$citaId]
            );

            return ['success' => true, 'data' => $ficha ?? null];
        } catch (Exception $e) {
            Logger::error('Error obteniendo ficha técnica: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener ficha']];
        }
    }

    /**
     * Crea una nueva ficha técnica
     */
    public function createFichaTecnica($citaId, $data, $groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $cita = $this->db->fetchOneQuery(
                'SELECT id_cita, groomer_id, servicio_id FROM citas WHERE id_cita = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$cita) {
                return ['success' => false, 'errors' => ['cita' => 'Cita no encontrada']];
            }

            if ($cita['groomer_id'] !== $groomer['id_groomer']) {
                return ['success' => false, 'errors' => ['authorization' => 'No tienes permiso para esta cita']];
            }

            $existente = $this->db->fetchOneQuery(
                'SELECT id_ficha FROM fichas_grooming WHERE cita_id = ? LIMIT 1',
                's',
                [$citaId]
            );

            if ($existente) {
                return ['success' => false, 'errors' => ['ficha' => 'Ya existe una ficha para esta cita']];
            }

            $estadoIngreso = trim((string)($data['estado_inicial'] ?? ''));
            $comentariosPost = trim((string)($data['observaciones'] ?? ''));
            $estadoFinal = trim((string)($data['estado_final'] ?? ''));
            $notasInternas = trim((string)($data['notas_internas'] ?? ''));

            $idFicha = $this->generateUUID();

            $this->db->runQuery(
                'INSERT INTO fichas_grooming (id_ficha, cita_id, estado_ingreso, estado_final, comentarios_post_servicio, notas_internas) VALUES (?, ?, ?, ?, ?, ?)',
                'ssssss',
                [
                    $idFicha,
                    $citaId,
                    $estadoIngreso !== '' ? $estadoIngreso : null,
                    $estadoFinal !== '' ? $estadoFinal : null,
                    $comentariosPost !== '' ? $comentariosPost : null,
                    $notasInternas !== '' ? $notasInternas : null
                ]
            );

            $this->createChecklistFromTemplate($idFicha, $cita['servicio_id']);

            $ficha = $this->db->fetchOneQuery(
                'SELECT * FROM fichas_grooming WHERE cita_id = ? LIMIT 1',
                's',
                [$citaId]
            );

            return ['success' => true, 'message' => 'Ficha técnica creada correctamente', 'data' => $ficha];
        } catch (Exception $e) {
            Logger::error('Error creando ficha técnica: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al crear ficha']];
        }
    }

    /**
     * Actualiza una ficha técnica existente
     */
    public function updateFichaTecnica($citaId, $data, $groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $cita = $this->db->fetchOneQuery(
                'SELECT id_cita, groomer_id, servicio_id FROM citas WHERE id_cita = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$cita) {
                return ['success' => false, 'errors' => ['cita' => 'Cita no encontrada']];
            }

            if ($cita['groomer_id'] !== $groomer['id_groomer']) {
                return ['success' => false, 'errors' => ['authorization' => 'No tienes permiso para esta cita']];
            }

            $ficha = $this->db->fetchOneQuery(
                'SELECT id_ficha FROM fichas_grooming WHERE cita_id = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$ficha) {
                return ['success' => false, 'errors' => ['ficha' => 'Ficha técnica no encontrada']];
            }

            $estadoIngreso = trim((string)($data['estado_inicial'] ?? ''));
            $estadoFinal = trim((string)($data['estado_final'] ?? ''));
            $comentariosPost = trim((string)($data['observaciones'] ?? ''));
            $notasInternas = trim((string)($data['notas_internas'] ?? ''));

            $this->db->runQuery(
                'UPDATE fichas_grooming SET estado_ingreso = ?, estado_final = ?, comentarios_post_servicio = ?, notas_internas = ? WHERE cita_id = ?',
                'sssss',
                [
                    $estadoIngreso !== '' ? $estadoIngreso : null,
                    $estadoFinal !== '' ? $estadoFinal : null,
                    $comentariosPost !== '' ? $comentariosPost : null,
                    $notasInternas !== '' ? $notasInternas : null,
                    $citaId
                ]
            );

            $fichaNueva = $this->db->fetchOneQuery(
                'SELECT * FROM fichas_grooming WHERE cita_id = ? LIMIT 1',
                's',
                [$citaId]
            );

            return ['success' => true, 'message' => 'Ficha técnica actualizada correctamente', 'data' => $fichaNueva];
        } catch (Exception $e) {
            Logger::error('Error actualizando ficha técnica: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al actualizar ficha']];
        }
    }

    /**
     * Obtiene fichas activas del groomer
     */
    public function getFichasActivas($groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $sql = "SELECT
                        fg.id_ficha,
                        c.id_cita,
                        c.fecha_hora_inicio,
                        c.estado AS cita_estado,
                        m.id_mascota,
                        m.nombre AS mascota_nombre,
                        m.especie,
                        m.raza,
                        s.id_servicio,
                        s.nombre_servicio,
                        u.nombre_completo AS cliente_nombre,
                        fg.estado_ingreso,
                        fg.estado_final,
                        fg.fecha_cierre
                    FROM fichas_grooming fg
                    INNER JOIN citas c ON c.id_cita = fg.cita_id
                    INNER JOIN mascotas m ON m.id_mascota = c.mascota_id
                    LEFT JOIN servicios s ON s.id_servicio = c.servicio_id
                    INNER JOIN usuarios u ON u.id_usuario = c.cliente_id
                    WHERE c.groomer_id = ?
                      AND c.estado NOT IN ('Cancelada')
                    ORDER BY c.fecha_hora_inicio DESC";

            $fichas = $this->db->fetchAllQuery($sql, 's', [$groomer['id_groomer']]);

            return ['success' => true, 'data' => $fichas ?? []];
        } catch (Exception $e) {
            Logger::error('Error obteniendo fichas activas: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener fichas']];
        }
    }

    /**
     * Obtiene items del checklist para una ficha
     */
    public function getChecklistItems($fichaId, $groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $ficha = $this->db->fetchOneQuery(
                'SELECT fg.id_ficha, c.groomer_id, c.servicio_id FROM fichas_grooming fg
                 INNER JOIN citas c ON c.id_cita = fg.cita_id
                 WHERE fg.id_ficha = ? LIMIT 1',
                's',
                [$fichaId]
            );

            if (!$ficha) {
                return ['success' => false, 'errors' => ['ficha' => 'Ficha no encontrada']];
            }

            if ($ficha['groomer_id'] !== $groomer['id_groomer']) {
                return ['success' => false, 'errors' => ['authorization' => 'No tienes permiso para acceder a esta ficha']];
            }

            $existingCount = $this->db->fetchOneQuery(
                'SELECT COUNT(*) AS total FROM checklist_servicio WHERE id_ficha = ? LIMIT 1',
                's',
                [$fichaId]
            );

            if (!(int)($existingCount['total'] ?? 0)) {
                $this->createChecklistFromTemplate($fichaId, $ficha['servicio_id']);
            }

            $sql = "SELECT
                        cs.id_tarea,
                        cs.id_ficha,
                        cs.item_id,
                        cs.tarea,
                        cs.completado,
                        cs.observacion,
                        cs.requiere_observacion,
                        ci.nombre_item,
                        COALESCE(sct.obligatorio, 1) AS obligatorio
                    FROM checklist_servicio cs
                    LEFT JOIN checklist_items ci ON ci.id_item = cs.item_id
                    LEFT JOIN fichas_grooming fg ON fg.id_ficha = cs.id_ficha
                    LEFT JOIN citas c ON c.id_cita = fg.cita_id
                    LEFT JOIN servicio_checklist_template sct ON sct.servicio_id = c.servicio_id AND sct.item_id = cs.item_id
                    WHERE cs.id_ficha = ?
                    ORDER BY COALESCE(sct.obligatorio, 1) DESC, cs.tarea ASC";

            $items = $this->db->fetchAllQuery($sql, 's', [$fichaId]);

            return ['success' => true, 'data' => $items ?? []];
        } catch (Exception $e) {
            Logger::error('Error obteniendo checklist: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener checklist']];
        }
    }

    /**
     * Actualiza un item del checklist
     */
    public function updateChecklistItem($tareaId, $data, $groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $tarea = $this->db->fetchOneQuery(
                'SELECT cs.id_tarea, fg.id_ficha, c.groomer_id FROM checklist_servicio cs
                 INNER JOIN fichas_grooming fg ON fg.id_ficha = cs.id_ficha
                 INNER JOIN citas c ON c.id_cita = fg.cita_id
                 WHERE cs.id_tarea = ? LIMIT 1',
                's',
                [$tareaId]
            );

            if (!$tarea) {
                return ['success' => false, 'errors' => ['tarea' => 'Tarea no encontrada']];
            }

            if ($tarea['groomer_id'] !== $groomer['id_groomer']) {
                return ['success' => false, 'errors' => ['authorization' => 'No tienes permiso para actualizar esta tarea']];
            }

            $completado = (int)($data['completado'] ?? 0);
            $observacion = trim((string)($data['observacion'] ?? ''));

            $this->db->runQuery(
                'UPDATE checklist_servicio SET completado = ?, observacion = ? WHERE id_tarea = ?',
                'iss',
                [
                    $completado,
                    $observacion !== '' ? $observacion : null,
                    $tareaId
                ]
            );

            $tareaActualizada = $this->db->fetchOneQuery(
                'SELECT * FROM checklist_servicio WHERE id_tarea = ? LIMIT 1',
                's',
                [$tareaId]
            );

            return ['success' => true, 'message' => 'Tarea actualizada correctamente', 'data' => $tareaActualizada];
        } catch (Exception $e) {
            Logger::error('Error actualizando checklist: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al actualizar tarea']];
        }
    }

    /**
     * Obtiene las fotos registradas para las fichas del groomer
     */
    public function getFotosDelGroomer($groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $sql = "SELECT
                        ff.id_foto,
                        ff.ficha_id,
                        ff.tipo_foto,
                        ff.url_foto,
                        ff.descripcion,
                        ff.fecha_subida,
                        fg.cita_id,
                        c.fecha_hora_inicio,
                        c.estado AS cita_estado,
                        m.nombre AS mascota_nombre,
                        s.nombre_servicio,
                        u.nombre_completo AS cliente_nombre
                    FROM fotos_ficha ff
                    INNER JOIN fichas_grooming fg ON fg.id_ficha = ff.ficha_id
                    INNER JOIN citas c ON c.id_cita = fg.cita_id
                    INNER JOIN mascotas m ON m.id_mascota = c.mascota_id
                    LEFT JOIN servicios s ON s.id_servicio = c.servicio_id
                    INNER JOIN usuarios u ON u.id_usuario = c.cliente_id
                    WHERE c.groomer_id = ?
                    ORDER BY ff.fecha_subida DESC";

            $fotos = $this->db->fetchAllQuery($sql, 's', [$groomer['id_groomer']]);

            return ['success' => true, 'data' => $fotos ?? []];
        } catch (Exception $e) {
            Logger::error('Error obteniendo fotos del groomer: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener fotos']];
        }
    }

    /**
     * Crea una foto para una ficha asociada a una cita del groomer
     */
    public function createFotoFicha($citaId, $tipoFoto, $descripcion, $uploadedFile, $groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $cita = $this->db->fetchOneQuery(
                'SELECT id_cita, groomer_id FROM citas WHERE id_cita = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$cita) {
                return ['success' => false, 'errors' => ['cita' => 'Cita no encontrada']];
            }

            if ($cita['groomer_id'] !== $groomer['id_groomer']) {
                return ['success' => false, 'errors' => ['authorization' => 'No tienes permiso para esta cita']];
            }

            $ficha = $this->db->fetchOneQuery(
                'SELECT id_ficha FROM fichas_grooming WHERE cita_id = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$ficha) {
                return ['success' => false, 'errors' => ['ficha' => 'No existe ficha para esta cita']];
            }

            $allowedTypes = ['Antes', 'Despues'];
            if (!in_array($tipoFoto, $allowedTypes, true)) {
                return ['success' => false, 'errors' => ['tipo_foto' => 'Tipo de foto inválido']];
            }

            if (!$uploadedFile || !isset($uploadedFile['tmp_name']) || !is_uploaded_file($uploadedFile['tmp_name'])) {
                return ['success' => false, 'errors' => ['foto' => 'Archivo de foto requerido']];
            }

            $uploadDir = __DIR__ . '/../../assets/uploads/groomer/fotos';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $extension = strtolower(pathinfo($uploadedFile['name'], PATHINFO_EXTENSION));
            $safeExtension = preg_replace('/[^a-z0-9]/', '', $extension) ?: 'jpg';
            $fileName = $this->generateUUID() . '.' . $safeExtension;
            $destination = $uploadDir . '/' . $fileName;

            if (!move_uploaded_file($uploadedFile['tmp_name'], $destination)) {
                return ['success' => false, 'errors' => ['foto' => 'No se pudo guardar la foto']];
            }

            $urlFoto = '/assets/uploads/groomer/fotos/' . $fileName;
            $fotoId = $this->generateUUID();

            $this->db->runQuery(
                'INSERT INTO fotos_ficha (id_foto, ficha_id, tipo_foto, url_foto, descripcion) VALUES (?, ?, ?, ?, ?)',
                'sssss',
                [
                    $fotoId,
                    $ficha['id_ficha'],
                    $tipoFoto,
                    $urlFoto,
                    $descripcion !== '' ? $descripcion : null
                ]
            );

            $foto = $this->db->fetchOneQuery(
                'SELECT * FROM fotos_ficha WHERE id_foto = ? LIMIT 1',
                's',
                [$fotoId]
            );

            return ['success' => true, 'message' => 'Foto guardada correctamente', 'data' => $foto];
        } catch (Exception $e) {
            Logger::error('Error creando foto de ficha: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al guardar foto']];
        }
    }

    /**
     * Obtiene los insumos asociados a las citas del groomer
     */
    public function getInsumosDelGroomer($groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $sql = "SELECT
                        ic.id_insumo_cita,
                        ic.cita_id,
                        ic.producto_id,
                        ic.cantidad_usada,
                        ic.cantidad_devuelta,
                        ic.cantidad_desperdiciada,
                        ic.observacion,
                        ic.fecha_registro,
                        p.nombre AS producto_nombre,
                        p.unidad_medida,
                        p.sku,
                        c.fecha_hora_inicio,
                        c.estado AS cita_estado,
                        m.nombre AS mascota_nombre,
                        s.nombre_servicio,
                        u.nombre_completo AS cliente_nombre
                    FROM insumos_cita ic
                    INNER JOIN citas c ON c.id_cita = ic.cita_id
                    INNER JOIN productos p ON p.id_producto = ic.producto_id
                    INNER JOIN mascotas m ON m.id_mascota = c.mascota_id
                    LEFT JOIN servicios s ON s.id_servicio = c.servicio_id
                    INNER JOIN usuarios u ON u.id_usuario = c.cliente_id
                    WHERE c.groomer_id = ?
                    ORDER BY ic.fecha_registro DESC";

            $insumos = $this->db->fetchAllQuery($sql, 's', [$groomer['id_groomer']]);

            return ['success' => true, 'data' => $insumos ?? []];
        } catch (Exception $e) {
            Logger::error('Error obteniendo insumos del groomer: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener insumos']];
        }
    }

    /**
     * Obtiene productos disponibles para uso de grooming
     */
    public function getProductosGrooming($groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $productos = $this->db->fetchAllQuery(
                "SELECT id_producto, nombre, unidad_medida, sku, imagen_url, stock_actual
                 FROM productos
                 WHERE es_insumo_grooming = 1 AND activo = 1
                 ORDER BY nombre ASC",
                null,
                []
            );

            return ['success' => true, 'data' => $productos ?? []];
        } catch (Exception $e) {
            Logger::error('Error obteniendo productos de grooming: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener productos']];
        }
    }

    /**
     * Registra insumo usado en una cita del groomer
     */
    public function createInsumoCita($citaId, $productoId, $data, $groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $cita = $this->db->fetchOneQuery(
                'SELECT id_cita, groomer_id FROM citas WHERE id_cita = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$cita) {
                return ['success' => false, 'errors' => ['cita' => 'Cita no encontrada']];
            }

            if ($cita['groomer_id'] !== $groomer['id_groomer']) {
                return ['success' => false, 'errors' => ['authorization' => 'No tienes permiso para esta cita']];
            }

            $producto = $this->db->fetchOneQuery(
                'SELECT id_producto, nombre FROM productos WHERE id_producto = ? AND es_insumo_grooming = 1 AND activo = 1 LIMIT 1',
                's',
                [$productoId]
            );

            if (!$producto) {
                return ['success' => false, 'errors' => ['producto' => 'Producto no encontrado o no es de grooming']];
            }

            $cantidad = (float)($data['cantidad_usada'] ?? 0);
            if ($cantidad <= 0) {
                return ['success' => false, 'errors' => ['cantidad_usada' => 'La cantidad debe ser mayor que cero']];
            }

            $cantidadDevuelta = (float)($data['cantidad_devuelta'] ?? 0);
            $cantidadDesperdiciada = (float)($data['cantidad_desperdiciada'] ?? 0);
            $observacion = trim((string)($data['observacion'] ?? ''));

            if ($cantidadDevuelta < 0) {
                return ['success' => false, 'errors' => ['cantidad_devuelta' => 'La cantidad devuelta no puede ser negativa']];
            }

            if ($cantidadDesperdiciada < 0) {
                return ['success' => false, 'errors' => ['cantidad_desperdiciada' => 'La cantidad desperdiciada no puede ser negativa']];
            }

            if (($cantidadDevuelta + $cantidadDesperdiciada) > $cantidad) {
                return ['success' => false, 'errors' => ['cantidad_devuelta' => 'La suma de devuelto y desperdiciado no puede superar la cantidad usada']];
            }

            $idInsumo = $this->generateUUID();
            $this->db->runQuery(
                'INSERT INTO insumos_cita (id_insumo_cita, cita_id, producto_id, cantidad_usada, cantidad_devuelta, cantidad_desperdiciada, observacion) VALUES (?, ?, ?, ?, ?, ?, ?)',
                'sssddds',
                [$idInsumo, $citaId, $productoId, $cantidad, $cantidadDevuelta, $cantidadDesperdiciada, $observacion !== '' ? $observacion : null]
            );

            $insumo = $this->db->fetchOneQuery(
                'SELECT ic.*, p.nombre AS producto_nombre, p.unidad_medida FROM insumos_cita ic INNER JOIN productos p ON p.id_producto = ic.producto_id WHERE ic.id_insumo_cita = ? LIMIT 1',
                's',
                [$idInsumo]
            );

            return ['success' => true, 'message' => 'Insumo registrado correctamente', 'data' => $insumo];
        } catch (Exception $e) {
            Logger::error('Error registrando insumo de cita: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al registrar insumo']];
        }
    }

    /**
     * Cierra un servicio de grooming y crea la notificación para el cliente.
     */
    public function closeService($citaId, $groomerUserId) {
        try {
            $groomer = $this->getGroomerByUserId($groomerUserId);
            if (!$groomer) {
                return ['success' => false, 'errors' => ['groomer' => 'Perfil de groomer no encontrado']];
            }

            $cita = $this->db->fetchOneQuery(
                'SELECT c.id_cita, c.groomer_id, c.cliente_id, c.mascota_id, c.estado, c.fecha_hora_inicio, m.nombre AS mascota_nombre, u.email AS cliente_email
                 FROM citas c
                 INNER JOIN mascotas m ON m.id_mascota = c.mascota_id
                 INNER JOIN usuarios u ON u.id_usuario = c.cliente_id
                 WHERE c.id_cita = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$cita) {
                return ['success' => false, 'errors' => ['cita' => 'Cita no encontrada']];
            }

            if ($cita['groomer_id'] !== $groomer['id_groomer']) {
                return ['success' => false, 'errors' => ['authorization' => 'No tienes permiso para cerrar esta cita']];
            }

            $estadoActual = strtolower(trim((string)($cita['estado'] ?? '')));
            if ($estadoActual === 'completada') {
                return ['success' => true, 'message' => 'El servicio ya estaba cerrado', 'data' => $cita];
            }

            if (in_array($estadoActual, ['cancelada', 'no asistio'], true)) {
                return ['success' => false, 'errors' => ['estado' => 'No se puede cerrar una cita cancelada o no asistida']];
            }

            $ficha = $this->db->fetchOneQuery(
                'SELECT id_ficha FROM fichas_grooming WHERE cita_id = ? LIMIT 1',
                's',
                [$citaId]
            );

            if (!$ficha) {
                return ['success' => false, 'errors' => ['ficha' => 'No existe una ficha para esta cita']];
            }

            $pendientes = $this->db->fetchOneQuery(
                'SELECT COUNT(*) AS total
                 FROM checklist_servicio cs
                 INNER JOIN fichas_grooming fg ON fg.id_ficha = cs.id_ficha
                 LEFT JOIN citas c ON c.id_cita = fg.cita_id
                 LEFT JOIN servicio_checklist_template sct ON sct.servicio_id = c.servicio_id AND sct.item_id = cs.item_id
                 WHERE fg.cita_id = ? AND COALESCE(sct.obligatorio, 1) = 1 AND cs.completado <> 1',
                's',
                [$citaId]
            );

            if ((int)($pendientes['total'] ?? 0) > 0) {
                return ['success' => false, 'errors' => ['checklist' => 'Hay tareas obligatorias pendientes']];
            }

            $notificacionExistente = $this->db->fetchOneQuery(
                "SELECT id_notificacion FROM notificaciones WHERE cita_id = ? AND tipo_evento = 'Listo_Recoger' LIMIT 1",
                's',
                [$citaId]
            );

            if ($notificacionExistente) {
                return ['success' => true, 'message' => 'El servicio ya fue notificado como listo para recoger', 'data' => $cita];
            }

            $fechaCierre = date('Y-m-d H:i:s');
            $mensaje = 'Tu mascota ' . ($cita['mascota_nombre'] ?? 'tu mascota') . ' está lista para recoger';
            $notificacionService = new NotificacionService();

            $this->db->beginTransaction();

            try {
                $this->db->runQuery(
                    'UPDATE fichas_grooming SET fecha_cierre = ? WHERE cita_id = ?',
                    'ss',
                    [$fechaCierre, $citaId]
                );

                $this->db->runQuery(
                    'UPDATE citas SET estado = ?, fecha_hora_fin = ?, duracion_real_minutos = TIMESTAMPDIFF(MINUTE, fecha_hora_inicio, ?) WHERE id_cita = ?',
                    'ssss',
                    ['Completada', $fechaCierre, $fechaCierre, $citaId]
                );

                $notificacionResult = $notificacionService->createNotification([
                    'cita_id' => $citaId,
                    'cliente_usuario_id' => $cita['cliente_id'],
                    'tipo_canal' => 'Email',
                    'tipo_evento' => 'Listo_Recoger',
                    'destino' => $cita['cliente_email'],
                    'mensaje' => $mensaje,
                    'fecha_programacion' => $fechaCierre,
                    'fecha_envio' => null,
                    'estado_envio' => 'Pendiente'
                ]);

                if (!$notificacionResult['success']) {
                    throw new Exception($notificacionResult['errors']['general'] ?? 'No se pudo crear la notificación');
                }

                $this->db->commit();

                return [
                    'success' => true,
                    'message' => 'Servicio cerrado y notificación creada correctamente',
                    'data' => [
                        'cita_id' => $citaId,
                        'fecha_cierre' => $fechaCierre,
                        'notificacion' => $notificacionResult['data'] ?? null
                    ]
                ];
            } catch (Exception $e) {
                $this->db->rollback();
                throw $e;
            }
        } catch (Exception $e) {
            Logger::error('Error cerrando servicio del groomer: ' . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al cerrar el servicio']];
        }
    }

    /**
     * Crea las tareas de checklist para una ficha usando la plantilla del servicio
     */
    private function createChecklistFromTemplate($fichaId, $servicioId) {
        $templateItems = $this->db->fetchAllQuery(
            'SELECT sct.item_id, sct.obligatorio, ci.nombre_item, ci.requiere_observacion
             FROM servicio_checklist_template sct
             INNER JOIN checklist_items ci ON ci.id_item = sct.item_id
             WHERE sct.servicio_id = ? AND ci.activo = 1
             ORDER BY ci.nombre_item ASC',
            's',
            [$servicioId]
        );

        if (!$templateItems) {
            return false;
        }

        foreach ($templateItems as $item) {
            $this->db->runQuery(
                'INSERT INTO checklist_servicio (id_tarea, id_ficha, item_id, tarea, completado, observacion, requiere_observacion) VALUES (?, ?, ?, ?, ?, ?, ?)',
                'ssssisi',
                [
                    $this->generateUUID(),
                    $fichaId,
                    $item['item_id'],
                    $item['nombre_item'],
                    0,
                    null,
                    (int)($item['requiere_observacion'] ?? 0)
                ]
            );
        }

        return true;
    }

    /**
     * Genera UUID v4
     */
    private function generateUUID() {
        return sprintf(
            '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
            mt_rand(0, 0xffff), mt_rand(0, 0xffff),
            mt_rand(0, 0xffff),
            mt_rand(0, 0x0fff) | 0x4000,
            mt_rand(0, 0x3fff) | 0x8000,
            mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
        );
    }
}
