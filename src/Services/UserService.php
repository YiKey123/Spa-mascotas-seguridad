<?php
/**
 * Servicio de Usuarios
 */

require_once __DIR__ . '/../Models/Usuario.php';
require_once __DIR__ . '/../Models/Groomer.php';
require_once __DIR__ . '/../Models/AuditLog.php';

class UserService {
    private $usuarioModel;
    private $groomerModel;
    private $auditModel;
    private $config;
    
    public function __construct() {
        $this->usuarioModel = new Usuario();
        $this->groomerModel = new Groomer();
        $this->auditModel = new AuditLog();
        $this->config = require __DIR__ . '/../../config/app.php';
    }
    
    /**
     * Obtiene un usuario por ID
     */
    public function getUserById($usuarioId) {
        try {
            $usuario = $this->usuarioModel->findById($usuarioId);
            
            if (!$usuario) {
                return ['success' => false, 'errors' => ['usuario' => 'Usuario no encontrado']];
            }
            
            return [
                'success' => true,
                'data' => $this->formatUserData($usuario)
            ];
            
        } catch (Exception $e) {
            Logger::error("Error obteniendo usuario: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener usuario']];
        }
    }
    
    /**
     * Actualiza datos del perfil
     */
    public function updateProfile($usuarioId, $data) {
        try {
            $usuario = $this->usuarioModel->findById($usuarioId);
            
            if (!$usuario) {
                return ['success' => false, 'errors' => ['usuario' => 'Usuario no encontrado']];
            }
            
            // Permite actualizar solo ciertos campos
            $allowedFields = ['nombre_completo', 'telefono', 'direccion_fisica'];
            $updateData = [];
            
            foreach ($allowedFields as $field) {
                if (isset($data[$field])) {
                    $updateData[$field] = $data[$field];
                }
            }
            
            if (empty($updateData)) {
                return ['success' => false, 'errors' => ['general' => 'No hay datos para actualizar']];
            }
            
            $this->usuarioModel->update($usuarioId, $updateData);
            
            // Registra auditoría
            $this->auditModel->create([
                'usuario_id' => $usuarioId,
                'rol_nombre' => $this->getRolName($usuario['rol_id']),
                'accion' => 'actualizacion_perfil',
                'descripcion' => 'Perfil actualizado',
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);
            
            $usuarioActualizado = $this->usuarioModel->findById($usuarioId);
            
            return [
                'success' => true,
                'message' => 'Perfil actualizado correctamente',
                'data' => $this->formatUserData($usuarioActualizado)
            ];
            
        } catch (Exception $e) {
            Logger::error("Error actualizando perfil: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al actualizar perfil']];
        }
    }
    
    /**
     * Crea un usuario de personal (Recepción o Groomer)
     */
    public function createStaff($dto, $createdByUsuarioId) {
        // Valida datos
        $errors = $dto->validate();
        if (!empty($errors)) {
            return ['success' => false, 'errors' => $errors];
        }
        
        try {
            // Verifica permisos - solo administrador puede crear personal
            $createdBy = $this->usuarioModel->findById($createdByUsuarioId);
            if (!$createdBy || $createdBy['rol_id'] !== 1) { // 1 = administrador
                return ['success' => false, 'errors' => ['permiso' => 'No tienes permiso para crear personal']];
            }
            
            // Verifica si email ya existe
            if ($this->usuarioModel->emailExists($dto->email)) {
                return ['success' => false, 'errors' => ['email' => 'El email ya está registrado']];
            }
            
            // Hash de contraseña
            $passwordHash = Helper::hashPassword($dto->password);
            
            // Crea usuario
            $usuarioData = [
                'rol_id' => $dto->rol_id,
                'nombre_completo' => $dto->nombre_completo,
                'email' => $dto->email,
                'telefono' => $dto->telefono ?? '',
                'ci' => $dto->ci ?? '',
                'password_hash' => $passwordHash,
                'esta_verificado' => 1, // Ya verificado por administrador
            ];
            
            $usuarioId = $this->usuarioModel->create($usuarioData);
            
            // Si es Groomer (rol_id = 3), crea registro en tabla groomers (no debe cancelar la creación si falla)
            if ($dto->rol_id === 3) {
                try {
                    $this->groomerModel->create([
                        'usuario_id' => $usuarioId
                    ]);
                } catch (Exception $e) {
                    Logger::error("Warning: fallo al crear groomer para usuario {$usuarioId}: " . $e->getMessage());
                }
            }

            // Registra auditoría (si falla, registrar y seguir)
            try {
                $this->auditModel->create([
                    'usuario_id' => $createdByUsuarioId,
                    'rol_nombre' => 'administrador',
                    'accion' => 'creacion_usuario_staff',
                    'tabla_afectada' => 'usuarios',
                    'registro_id' => $usuarioId,
                    'descripcion' => "Usuario {$this->getRolName($dto->rol_id)} creado: {$dto->email}",
                    'ip_address' => Helper::getClientIP(),
                    'user_agent' => Helper::getUserAgent()
                ]);
            } catch (Exception $e) {
                Logger::error("Warning: fallo al registrar auditoría para creación de usuario {$usuarioId}: " . $e->getMessage());
            }

            return [
                'success' => true,
                'message' => 'Personal creado correctamente',
                'usuario_id' => $usuarioId
            ];
            
        } catch (Exception $e) {
            Logger::error("Error creando staff: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al crear personal']];
        }
    }
    
    /**
     * Obtiene todos los usuarios (solo para administrador)
     */
    public function getAllUsers($rolFilter = null) {
        try {
            $sql = "SELECT u.id_usuario, u.rol_id, u.nombre_completo, u.email, u.telefono, u.activo, u.ultimo_acceso, u.fecha_registro
                    FROM usuarios u
                    WHERE 1 = 1";
            
            $params = [];
            $types = '';
            
            if ($rolFilter !== null) {
                $sql .= " AND u.rol_id = ?";
                $params[] = $rolFilter;
                $types = 'i';
            }
            
            $sql .= " ORDER BY u.fecha_registro DESC";
            
            $model = new Model();
            $usuarios = $model->fetchAllQuery($sql, $types, $params);
            
            return ['success' => true, 'data' => $usuarios];
            
        } catch (Exception $e) {
            Logger::error("Error obteniendo usuarios: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener usuarios']];
        }
    }

    /**
     * Edita un empleado (solo recepcion/groomer)
     */
    public function updateStaff($usuarioId, $data, $updatedByUsuarioId) {
        try {
            $updatedBy = $this->usuarioModel->findById($updatedByUsuarioId);
            if (!$updatedBy || (int)$updatedBy['rol_id'] !== 1) {
                return ['success' => false, 'errors' => ['permiso' => 'No tienes permiso para editar usuarios']];
            }

            $usuario = $this->usuarioModel->findById($usuarioId);
            if (!$usuario) {
                return ['success' => false, 'errors' => ['usuario' => 'Usuario no encontrado']];
            }

            if (!in_array((int)$usuario['rol_id'], [2, 3], true)) {
                return ['success' => false, 'errors' => ['usuario' => 'Solo se pueden editar empleados (Recepción/Groomer)']];
            }

            $nombre = trim($data['nombre_completo'] ?? '');
            $email = trim($data['email'] ?? '');
            $telefono = trim($data['telefono'] ?? '');
            $ci = trim($data['ci'] ?? '');
            $rolId = isset($data['rol_id']) ? (int)$data['rol_id'] : null;

            $errors = [];

            if ($nombre === '') {
                $errors['nombre_completo'] = 'El nombre completo es requerido';
            }

            if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $errors['email'] = 'Email válido requerido';
            }

            if (!in_array($rolId, [2, 3], true)) {
                $errors['rol_id'] = 'Rol inválido (debe ser Recepción o Groomer)';
            }

            if (!empty($errors)) {
                return ['success' => false, 'errors' => $errors];
            }

            $model = new Model();

            $existing = $model->fetchOneQuery(
                "SELECT id_usuario FROM usuarios WHERE email = ? AND id_usuario <> ? LIMIT 1",
                'ss',
                [$email, $usuarioId]
            );

            if ($existing) {
                return ['success' => false, 'errors' => ['email' => 'El email ya está registrado por otro usuario']];
            }

            $model->runQuery(
                "UPDATE usuarios
                 SET nombre_completo = ?, email = ?, telefono = ?, ci = ?, rol_id = ?
                 WHERE id_usuario = ?",
                'ssssis',
                [$nombre, $email, $telefono, $ci, $rolId, $usuarioId]
            );

            // Si pasa a Groomer y no tiene registro, crearlo.
            if ($rolId === 3 && !$this->groomerModel->findByUsuarioId($usuarioId)) {
                $this->groomerModel->create([
                    'usuario_id' => $usuarioId
                ]);
            }

            $this->auditModel->create([
                'usuario_id' => $updatedByUsuarioId,
                'rol_nombre' => 'administrador',
                'accion' => 'edicion_usuario_staff',
                'tabla_afectada' => 'usuarios',
                'registro_id' => $usuarioId,
                'descripcion' => "Usuario staff editado: {$email}",
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);

            return [
                'success' => true,
                'message' => 'Empleado actualizado correctamente'
            ];

        } catch (Exception $e) {
            Logger::error("Error editando staff: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al editar empleado']];
        }
    }
    
    /**
     * Cambia el estado de un usuario
     */
    public function changeUserStatus($usuarioId, $activo, $changedByUsuarioId) {
        try {
            // Verifica permisos
            $changedBy = $this->usuarioModel->findById($changedByUsuarioId);
            if (!$changedBy || $changedBy['rol_id'] !== 1) { // 1 = administrador
                return ['success' => false, 'errors' => ['permiso' => 'No tienes permiso']];
            }
            
            $usuario = $this->usuarioModel->findById($usuarioId);
            if (!$usuario) {
                return ['success' => false, 'errors' => ['usuario' => 'Usuario no encontrado']];
            }
            
            if ($activo) {
                $this->usuarioModel->activate($usuarioId);
                $accion = 'activacion_usuario';
            } else {
                $this->usuarioModel->deactivate($usuarioId);
                $accion = 'desactivacion_usuario';
            }
            
            // Registra auditoría
            $this->auditModel->create([
                'usuario_id' => $changedByUsuarioId,
                'rol_nombre' => 'administrador',
                'accion' => $accion,
                'tabla_afectada' => 'usuarios',
                'registro_id' => $usuarioId,
                'descripcion' => "Usuario {$usuario['email']} ha sido " . ($activo ? 'activado' : 'desactivado'),
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);
            
            return ['success' => true, 'message' => "Usuario " . ($activo ? 'activado' : 'desactivado') . " correctamente"];
            
        } catch (Exception $e) {
            Logger::error("Error cambiando estado: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al cambiar estado']];
        }
    }
    
    /**
     * Formatea datos del usuario
     */
    private function formatUserData($usuario) {
        return [
            'id_usuario' => $usuario['id_usuario'],
            'nombre_completo' => $usuario['nombre_completo'],
            'email' => $usuario['email'],
            'telefono' => $usuario['telefono'] ?? '',
            'ci' => $usuario['ci'] ?? '',
            'direccion_fisica' => $usuario['direccion_fisica'] ?? '',
            'rol_id' => $usuario['rol_id'],
            'rol_nombre' => $this->getRolName($usuario['rol_id']),
            'esta_verificado' => (bool)$usuario['esta_verificado'],
            'activo' => (bool)$usuario['activo'],
                'debe_cambiar_password' => in_array((int)$usuario['rol_id'], [1, 2, 3], true) && empty($usuario['ultimo_acceso']),
            'two_factor_enabled' => (bool)$usuario['two_factor_enabled'],
            'fecha_registro' => $usuario['fecha_registro'],
            'ultimo_acceso' => $usuario['ultimo_acceso']
        ];
    }
    
    /**
     * Obtiene el nombre del rol
     */
    private function getRolName($rolId) {
        $roles = [
            1 => 'administrador',
            2 => 'recepcion',
            3 => 'groomer',
            4 => 'cliente'
        ];
        return $roles[$rolId] ?? 'desconocido';
    }
}

// Requiere Model
require_once __DIR__ . '/../Models/Model.php';
