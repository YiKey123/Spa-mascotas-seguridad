<?php
/**
 * Servicio de mascotas del cliente.
 */

require_once __DIR__ . '/../Models/Model.php';

class ClienteMascotaService {
    private $db;

    public function __construct() {
        $this->db = new Model();
    }

    /**
     * Estima el tamaño de la mascota según su peso actual.
     */
    private function estimarTamano($pesoActual) {
        if ($pesoActual === null || $pesoActual === '') {
            return 'Sin dato';
        }

        $peso = (float) $pesoActual;

        if ($peso < 10) {
            return 'Pequeño';
        }

        if ($peso < 25) {
            return 'Mediano';
        }

        return 'Grande';
    }

    /**
     * Valida campos editables de mascota.
     */
    private function validateMascotaData($data) {
        $nombre = trim((string)($data['nombre'] ?? ''));
        $especie = trim((string)($data['especie'] ?? ''));
        $raza = trim((string)($data['raza'] ?? ''));
        $fechaNacimiento = trim((string)($data['fecha_nacimiento'] ?? ''));
        $alergias = trim((string)($data['alergias'] ?? ''));
        $temperamento = trim((string)($data['temperamento'] ?? ''));
        $observaciones = trim((string)($data['observaciones'] ?? ''));

        $especiesPermitidas = ['Perro', 'Gato', 'Otro'];
        $temperamentosPermitidos = ['Tranquilo', 'Nervioso', 'Agresivo', 'Inquieto'];
        $errors = [];

        if ($nombre === '') {
            $errors['nombre'] = 'El nombre es requerido';
        }

        if ($especie === '' || !in_array($especie, $especiesPermitidas, true)) {
            $errors['especie'] = 'La especie es inválida';
        }

        if ($raza === '') {
            $errors['raza'] = 'La raza es requerida';
        }

        if ($fechaNacimiento === '') {
            $errors['fecha_nacimiento'] = 'La fecha de nacimiento es requerida';
        } else {
            $fechaTs = strtotime($fechaNacimiento);
            if ($fechaTs === false) {
                $errors['fecha_nacimiento'] = 'Formato de fecha inválido';
            }
        }

        if ($temperamento === '' || !in_array($temperamento, $temperamentosPermitidos, true)) {
            $errors['temperamento'] = 'El temperamento es inválido';
        }

        return [
            'errors' => $errors,
            'data' => [
                'nombre' => $nombre,
                'especie' => $especie,
                'raza' => $raza,
                'fecha_nacimiento' => $fechaNacimiento,
                'alergias' => $alergias,
                'temperamento' => $temperamento,
                'observaciones' => $observaciones
            ]
        ];
    }

    /**
     * Busca una mascota por id validando acceso del usuario.
     */
    private function findMascotaForUser($usuarioId, $mascotaId) {
        $sql = "SELECT DISTINCT
                    m.id_mascota,
                    m.propietario_id
                FROM mascotas m
                LEFT JOIN mascota_dueno md ON md.mascota_id = m.id_mascota
                WHERE m.id_mascota = ?
                  AND (m.propietario_id = ? OR md.usuario_id = ?)
                LIMIT 1";

        return $this->db->fetchOneQuery($sql, 'sss', [$mascotaId, $usuarioId, $usuarioId]);
    }

    /**
     * Obtiene las mascotas del cliente autenticado.
     */
    public function getMisMascotas($usuarioId) {
        try {
            $sql = "SELECT DISTINCT
                        m.id_mascota,
                        m.nombre,
                        m.especie,
                        m.raza,
                        m.peso_actual,
                        m.temperamento,
                        m.alergias,
                        m.fecha_registro
                    FROM mascotas m
                    LEFT JOIN mascota_dueno md ON md.mascota_id = m.id_mascota
                    WHERE m.propietario_id = ?
                       OR md.usuario_id = ?
                    ORDER BY m.fecha_registro DESC, m.nombre ASC";

            $mascotas = $this->db->fetchAllQuery($sql, 'ss', [$usuarioId, $usuarioId]);

            $mascotas = array_map(function ($mascota) {
                $mascota['tamano'] = $this->estimarTamano($mascota['peso_actual'] ?? null);
                return $mascota;
            }, $mascotas);

            return [
                'success' => true,
                'data' => $mascotas
            ];
        } catch (Exception $e) {
            Logger::error('Error obteniendo mascotas del cliente: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al obtener mascotas']
            ];
        }
    }

    /**
     * Crea una mascota y la relaciona con el cliente autenticado.
     */
    public function createMascota($usuarioId, $data) {
        $validation = $this->validateMascotaData($data);
        $errors = $validation['errors'];
        $payload = $validation['data'];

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

            $idMascota = Helper::generateUUID();

            $this->db->runQuery(
                'INSERT INTO mascotas (id_mascota, propietario_id, nombre, especie, raza, fecha_nacimiento, peso_actual, restricciones_medicas, alergias, temperamento, observaciones_comportamiento, vacunas_al_dia) VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, 1)',
                'sssssssss',
                [
                    $idMascota,
                    $usuarioId,
                    $payload['nombre'],
                    $payload['especie'],
                    $payload['raza'],
                    $payload['fecha_nacimiento'],
                    $payload['alergias'] ?: null,
                    $payload['temperamento'],
                    $payload['observaciones'] ?: null
                ]
            );

            $this->db->runQuery(
                'INSERT INTO mascota_dueno (mascota_id, usuario_id, es_principal) VALUES (?, ?, 1)',
                'ss',
                [$idMascota, $usuarioId]
            );

            return [
                'success' => true,
                'message' => 'Mascota registrada correctamente',
                'data' => [
                    'id_mascota' => $idMascota
                ]
            ];
        } catch (Exception $e) {
            try {
                if (!empty($idMascota)) {
                    $this->db->runQuery('DELETE FROM mascota_dueno WHERE mascota_id = ?', 's', [$idMascota]);
                    $this->db->runQuery('DELETE FROM mascotas WHERE id_mascota = ?', 's', [$idMascota]);
                }
            } catch (Exception $rollbackError) {
                // ignorar limpieza de compensación
            }

            Logger::error('Error creando mascota del cliente: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al registrar mascota']
            ];
        }
    }

    /**
     * Actualiza una mascota del cliente autenticado.
     */
    public function updateMascota($usuarioId, $mascotaId, $data) {
        $validation = $this->validateMascotaData($data);
        if (!empty($validation['errors'])) {
            return [
                'success' => false,
                'errors' => $validation['errors']
            ];
        }

        try {
            $mascota = $this->findMascotaForUser($usuarioId, $mascotaId);
            if (!$mascota) {
                return [
                    'success' => false,
                    'errors' => ['mascota' => 'Mascota no encontrada']
                ];
            }

            $payload = $validation['data'];
            $this->db->runQuery(
                'UPDATE mascotas SET nombre = ?, especie = ?, raza = ?, fecha_nacimiento = ?, alergias = ?, temperamento = ?, observaciones_comportamiento = ? WHERE id_mascota = ?',
                'ssssssss',
                [
                    $payload['nombre'],
                    $payload['especie'],
                    $payload['raza'],
                    $payload['fecha_nacimiento'],
                    $payload['alergias'] ?: null,
                    $payload['temperamento'],
                    $payload['observaciones'] ?: null,
                    $mascotaId
                ]
            );

            return [
                'success' => true,
                'message' => 'Mascota actualizada correctamente'
            ];
        } catch (Exception $e) {
            Logger::error('Error actualizando mascota del cliente: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al actualizar mascota']
            ];
        }
    }

    /**
     * Elimina una mascota del cliente autenticado.
     */
    public function deleteMascota($usuarioId, $mascotaId) {
        try {
            $mascota = $this->findMascotaForUser($usuarioId, $mascotaId);
            if (!$mascota) {
                return [
                    'success' => false,
                    'errors' => ['mascota' => 'Mascota no encontrada']
                ];
            }

            if (($mascota['propietario_id'] ?? null) === $usuarioId) {
                $this->db->runQuery('DELETE FROM mascota_dueno WHERE mascota_id = ?', 's', [$mascotaId]);
                $this->db->runQuery('DELETE FROM mascotas WHERE id_mascota = ?', 's', [$mascotaId]);
            } else {
                $this->db->runQuery('DELETE FROM mascota_dueno WHERE mascota_id = ? AND usuario_id = ?', 'ss', [$mascotaId, $usuarioId]);
            }

            return [
                'success' => true,
                'message' => 'Mascota eliminada correctamente'
            ];
        } catch (Exception $e) {
            Logger::error('Error eliminando mascota del cliente: ' . $e->getMessage());
            return [
                'success' => false,
                'errors' => ['general' => 'Error al eliminar mascota']
            ];
        }
    }
}
