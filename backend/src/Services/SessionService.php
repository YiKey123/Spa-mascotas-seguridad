<?php
/**
 * Servicio de Sesiones
 */

require_once __DIR__ . '/../Models/UserSession.php';
require_once __DIR__ . '/../Models/Usuario.php';
require_once __DIR__ . '/../Models/AuditLog.php';

class SessionService {
    private $sessionModel;
    private $usuarioModel;
    private $auditModel;
    
    public function __construct() {
        $this->sessionModel = new UserSession();
        $this->usuarioModel = new Usuario();
        $this->auditModel = new AuditLog();
    }
    
    /**
     * Refresca el token
     */
    public function refreshToken($refreshToken) {
        try {
            $decoded = JWT::decodeRefreshToken($refreshToken);
            
            if (!$decoded) {
                return ['success' => false, 'errors' => ['token' => 'Refresh token inválido o expirado']];
            }
            
            // Verifica que la sesión exista
            $session = $this->sessionModel->findByRefreshToken($refreshToken);
            
            if (!$session) {
                return ['success' => false, 'errors' => ['token' => 'Sesión no encontrada']];
            }
            
            // Obtiene el usuario
            $usuario = $this->usuarioModel->findById($decoded['usuario_id']);
            
            if (!$usuario) {
                return ['success' => false, 'errors' => ['usuario' => 'Usuario no encontrado']];
            }
            
            // Genera nuevo JWT
            $jwtPayload = [
                'usuario_id' => $usuario['id_usuario'],
                'email' => $usuario['email'],
                'nombre_completo' => $usuario['nombre_completo'],
                'rol_id' => $usuario['rol_id']
            ];
            
            $newJwt = JWT::encode($jwtPayload);
            
            // Opcionalmente, rota el refresh token
            $newRefreshToken = JWT::encodeRefreshToken([
                'usuario_id' => $usuario['id_usuario'],
                'session_id' => Helper::generateToken(16)
            ]);
            
            // Actualiza sesión
            $config = require __DIR__ . '/../../config/auth.php';
            $expirationTime = date('Y-m-d H:i:s', time() + $config['jwt']['expires_in']);
            
            // Elimina la sesión antigua y crea una nueva
            $this->sessionModel->delete($session['id_sesion']);
            
            $this->sessionModel->create([
                'usuario_id' => $usuario['id_usuario'],
                'token_jwt' => $newJwt,
                'refresh_token' => $newRefreshToken,
                'ip_address' => $session['ip_address'],
                'user_agent' => $session['user_agent'],
                'fecha_expiracion' => $expirationTime
            ]);
            
            // Registra auditoría
            $this->auditModel->create([
                'usuario_id' => $usuario['id_usuario'],
                'rol_nombre' => $this->getRolName($usuario['rol_id']),
                'accion' => 'refresh_token',
                'descripcion' => 'Token renovado',
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);
            
            return [
                'success' => true,
                'access_token' => $newJwt,
                'refresh_token' => $newRefreshToken,
                'token_type' => 'Bearer'
            ];
            
        } catch (Exception $e) {
            Logger::error("Error refrescando token: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al refrescar token']];
        }
    }
    
    /**
     * Cierra la sesión actual
     */
    public function logout($usuarioId) {
        try {
            $token = JWT::getToken();
            
            if ($token) {
                $session = $this->sessionModel->findByToken($token);
                if ($session) {
                    $this->sessionModel->delete($session['id_sesion']);
                }
            }
            
            // Registra auditoría
            $usuario = $this->usuarioModel->findById($usuarioId);
            if ($usuario) {
                $this->auditModel->create([
                    'usuario_id' => $usuarioId,
                    'rol_nombre' => $this->getRolName($usuario['rol_id']),
                    'accion' => 'logout',
                    'descripcion' => 'Cierre de sesión',
                    'ip_address' => Helper::getClientIP(),
                    'user_agent' => Helper::getUserAgent()
                ]);
            }
            
            return ['success' => true, 'message' => 'Sesión cerrada correctamente'];
            
        } catch (Exception $e) {
            Logger::error("Error en logout: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al cerrar sesión']];
        }
    }
    
    /**
     * Obtiene las sesiones activas del usuario
     */
    public function getActiveSessions($usuarioId) {
        try {
            $sessions = $this->sessionModel->findByUsuarioId($usuarioId);
            
            $activeSessions = [];
            foreach ($sessions as $session) {
                $activeSessions[] = [
                    'id' => $session['id_sesion'],
                    'ip_address' => $session['ip_address'],
                    'user_agent' => $session['user_agent'],
                    'created_at' => $session['created_at'],
                    'expires_at' => $session['fecha_expiracion']
                ];
            }
            
            return ['success' => true, 'data' => $activeSessions];
            
        } catch (Exception $e) {
            Logger::error("Error obteniendo sesiones: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al obtener sesiones']];
        }
    }
    
    /**
     * Elimina una sesión específica
     */
    public function removeSession($sessionId) {
        try {
            $this->sessionModel->delete($sessionId);
            return ['success' => true, 'message' => 'Sesión eliminada'];
        } catch (Exception $e) {
            Logger::error("Error eliminando sesión: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al eliminar sesión']];
        }
    }
    
    /**
     * Limpia sesiones expiradas
     */
    public function cleanExpiredSessions() {
        try {
            $count = $this->sessionModel->deleteExpired();
            Logger::info("Sesiones expiradas limpiadas", ['count' => $count]);
            return $count;
        } catch (Exception $e) {
            Logger::error("Error limpiando sesiones: " . $e->getMessage());
            return 0;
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
