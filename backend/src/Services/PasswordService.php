<?php
/**
 * Servicio de Recuperación de Contraseña
 */

require_once __DIR__ . '/../Models/Usuario.php';
require_once __DIR__ . '/../Models/UsuarioTemporal.php';
require_once __DIR__ . '/../Models/AuditLog.php';

class PasswordService {
    private $usuarioModel;
    private $usuarioTemporalModel;
    private $auditModel;
    private $config;
    
    public function __construct() {
        $this->usuarioModel = new Usuario();
        $this->usuarioTemporalModel = new UsuarioTemporal();
        $this->auditModel = new AuditLog();
        $this->config = require __DIR__ . '/../../config/app.php';
    }
    
    /**
     * Solicita recuperación de contraseña
     */
    public function requestPasswordReset($email) {
        try {
            $usuario = $this->usuarioModel->findByEmail($email);
            
            if (!$usuario) {
                // Por seguridad, no revela si el email existe
                return ['success' => true, 'message' => 'Si el email existe, recibirás instrucciones'];
            }
            
            // Genera token de recuperación
            $token = Helper::generateToken();
            $expirationTime = Helper::addMinutesToNow($this->config['password_reset_expiration_minutes']);
            
            $this->usuarioTemporalModel->create([
                'email' => $email,
                'token_validacion' => $token,
                'fecha_expiracion' => $expirationTime,
                'datos_json' => json_encode(['tipo' => 'recuperacion_password', 'usuario_id' => $usuario['id_usuario']])
            ]);
            
            // Envía correo
            $mailService = new MailService();
            $resetUrl = getenv('FRONTEND_URL') . "/reset-password?token=$token";
            $mailService->sendPasswordResetEmail($email, $usuario['nombre_completo'], $resetUrl);
            
            // Registra auditoría
            $this->auditModel->create([
                'usuario_id' => $usuario['id_usuario'],
                'rol_nombre' => $this->getRolName($usuario['rol_id']),
                'accion' => 'solicitud_recuperacion_password',
                'descripcion' => 'Solicitud de recuperación de contraseña',
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);
            
            return ['success' => true, 'message' => 'Si el email existe, recibirás instrucciones'];
            
        } catch (Exception $e) {
            Logger::error("Error en solicitud de recuperación: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al procesar solicitud']];
        }
    }
    
    /**
     * Reestablece la contraseña
     */
    public function resetPassword($dto) {
        $errors = $dto->validate();
        if (!empty($errors)) {
            return ['success' => false, 'errors' => $errors];
        }
        
        try {
            $tempData = $this->usuarioTemporalModel->findByToken($dto->token);
            
            if (!$tempData) {
                return ['success' => false, 'errors' => ['token' => 'Token inválido o expirado']];
            }
            
            $datos = json_decode($tempData['datos_json'], true);
            
            if ($datos['tipo'] !== 'recuperacion_password') {
                return ['success' => false, 'errors' => ['token' => 'Token inválido']];
            }
            
            $usuarioId = $datos['usuario_id'];
            
            // Hash de nueva contraseña
            $passwordHash = Helper::hashPassword($dto->password);
            
            // Actualiza contraseña
            $this->usuarioModel->updatePassword($usuarioId, $passwordHash);
            
            // Elimina token temporal
            $this->usuarioTemporalModel->delete($tempData['id_temp']);
            
            // Invalida todas las sesiones del usuario
            $sessionModel = new UserSession();
            $sessionModel->deleteUserSessions($usuarioId);
            
            // Registra auditoría
            $usuario = $this->usuarioModel->findById($usuarioId);
            $this->auditModel->create([
                'usuario_id' => $usuarioId,
                'rol_nombre' => $this->getRolName($usuario['rol_id']),
                'accion' => 'recuperacion_password',
                'descripcion' => 'Contraseña reestablecida',
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);
            
            return ['success' => true, 'message' => 'Contraseña reestablecida correctamente. Inicia sesión con tu nueva contraseña.'];
            
        } catch (Exception $e) {
            Logger::error("Error en reestablecimiento: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al reestablecer contraseña']];
        }
    }
    
    /**
     * Cambia la contraseña del usuario autenticado
     */
    public function changePassword($usuarioId, $dto) {
        $errors = $dto->validate();
        if (!empty($errors)) {
            return ['success' => false, 'errors' => $errors];
        }
        
        try {
            $usuario = $this->usuarioModel->findById($usuarioId);
            
            if (!$usuario) {
                return ['success' => false, 'errors' => ['usuario' => 'Usuario no encontrado']];
            }
            
            // Verifica contraseña actual
            if (!Helper::verifyPassword($dto->current_password, $usuario['password_hash'])) {
                return ['success' => false, 'errors' => ['current_password' => 'Contraseña actual incorrecta']];
            }
            
            // Hash de nueva contraseña
            $passwordHash = Helper::hashPassword($dto->new_password);
            
            // Actualiza contraseña
            $this->usuarioModel->updatePassword($usuarioId, $passwordHash);
            
            // Registra auditoría
            $this->auditModel->create([
                'usuario_id' => $usuarioId,
                'rol_nombre' => $this->getRolName($usuario['rol_id']),
                'accion' => 'cambio_password',
                'descripcion' => 'Contraseña cambiada',
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);
            
            return ['success' => true, 'message' => 'Contraseña cambiada correctamente'];
            
        } catch (Exception $e) {
            Logger::error("Error al cambiar contraseña: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al cambiar contraseña']];
        }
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

// Requiere MailService
require_once __DIR__ . '/MailService.php';
require_once __DIR__ . '/../Models/UserSession.php';
