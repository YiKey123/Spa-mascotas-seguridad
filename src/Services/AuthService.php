<?php
/**
 * Servicio de Autenticación
 * Maneja registro, login, tokens y verificación
 */

require_once __DIR__ . '/../Models/Usuario.php';
require_once __DIR__ . '/../Models/Cliente.php';
require_once __DIR__ . '/../Models/UsuarioTemporal.php';
require_once __DIR__ . '/../Models/UserSession.php';
require_once __DIR__ . '/../Models/AuditLog.php';

class AuthService {
    private $usuarioModel;
    private $clienteModel;
    private $usuarioTemporalModel;
    private $sessionModel;
    private $auditModel;
    private $config;
    
    public function __construct() {
        $this->usuarioModel = new Usuario();
        $this->clienteModel = new Cliente();
        $this->usuarioTemporalModel = new UsuarioTemporal();
        $this->sessionModel = new UserSession();
        $this->auditModel = new AuditLog();
        $this->config = require __DIR__ . '/../../config/app.php';
    }
    
    /**
     * Registra un nuevo cliente
     */
    public function registerClient($dto) {
        // Valida datos
        $errors = $dto->validate();
        if (!empty($errors)) {
            return ['success' => false, 'errors' => $errors];
        }
        
        // Verifica si email ya existe
        if ($this->usuarioModel->emailExists($dto->email)) {
            return ['success' => false, 'errors' => ['email' => 'El email ya está registrado']];
        }
        
        try {
            // Hash de contraseña
                    $passwordHash = Helper::hashPassword($dto->password);
            
            // Crea usuario con rol Cliente (id: 4)
            $usuarioData = [
                'rol_id' => 4, // Cliente
                'nombre_completo' => $dto->nombre_completo,
                'email' => $dto->email,
                'telefono' => $dto->telefono ?? '',
                'ci' => $dto->ci,
                'direccion_fisica' => $dto->direccion_fisica ?? '',
                'password_hash' => $passwordHash,
                'esta_verificado' => 0, // No verificado por defecto
            ];
            
            $usuarioId = $this->usuarioModel->create($usuarioData);
            if (!$usuarioId) {
                throw new Exception('No se pudo crear el usuario');
            }
            
            // Crea registro en clientes
            $clienteId = $this->clienteModel->create([
                'usuario_id' => $usuarioId
            ]);
            if (!$clienteId) {
                throw new Exception('No se pudo crear el registro de cliente');
            }
            
            // Genera token de verificación
            // Generar token firmado JWT con expiración real (15 minutos por config)
            $expirySeconds = Helper::minutesToSeconds($this->config['email_verification_expiration_minutes']);
            require_once __DIR__ . '/../Utils/JWT.php';
            $verificationPayload = ['tipo' => 'verificacion_email', 'email' => $dto->email, 'usuario_id' => $usuarioId];
            $token = JWT::encodeWithExpiry($verificationPayload, $expirySeconds);
            $expirationTime = Helper::addMinutesToNow($this->config['email_verification_expiration_minutes']);
            $numericCode = rand(100000, 999999);

            $this->usuarioTemporalModel->create([
                'email' => $dto->email,
                'token_validacion' => $token,
                'fecha_expiracion' => $expirationTime,
                'datos_json' => json_encode(array_merge($verificationPayload, ['codigo' => $numericCode]))
            ]);

            // Enviar correo de verificación (incluye código numérico opcional)
            $mailService = new MailService();
            // Usar routing con hash para SPA: /#/verify-email?token=...
            $verificationUrl = rtrim(getenv('FRONTEND_URL'), '/') . "/#/verify-email?token=$token";
            $mailSent = $mailService->sendVerificationEmail($dto->email, $dto->nombre_completo, $verificationUrl, $numericCode);
            
            // Registra auditoría
            $this->auditModel->create([
                'usuario_id' => $usuarioId,
                'rol_nombre' => 'cliente',
                'accion' => 'registro_cliente',
                'tabla_afectada' => 'usuarios',
                'registro_id' => $usuarioId,
                'descripcion' => "Cliente registrado: {$dto->email}",
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);
            
            if (!$mailSent) {
                Logger::warning("No se pudo enviar el correo de verificación a {$dto->email}");
                if (!empty($this->config['app_debug'])) {
                    return [
                        'success' => true,
                        'message' => 'Registro exitoso, pero el correo no pudo enviarse. Usa el código de verificación mostrado en desarrollo.',
                        'usuario_id' => $usuarioId,
                        'verification_code' => $numericCode
                    ];
                }
            }
            
            return [
                'success' => true,
                'message' => 'Registro exitoso. Verifica tu correo para activar la cuenta.',
                'usuario_id' => $usuarioId
            ];
            
        } catch (Exception $e) {
            Logger::error("Error al registrar cliente: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al registrar. Intenta más tarde.']];
        }
    }
    
    /**
     * Realiza login
     */
    public function login($dto, $ipAddress, $userAgent) {
        // Valida datos
        $errors = $dto->validate();
        if (!empty($errors)) {
            return ['success' => false, 'errors' => $errors];
        }
        
        try {
            // Busca usuario por email
            $usuario = $this->usuarioModel->findByEmail($dto->email);
            
            if (!$usuario) {
                // Registra intento fallido
                $this->auditModel->create([
                    'accion' => 'login_fallido',
                    'descripcion' => "Intento de login con email no registrado: {$dto->email}",
                    'ip_address' => $ipAddress,
                    'user_agent' => $userAgent
                ]);
                
                return ['success' => false, 'errors' => ['email' => 'Credenciales inválidas']];
            }
            
            // Verifica si está bloqueado temporalmente
            if ($usuario['bloqueado_hasta'] && strtotime($usuario['bloqueado_hasta']) > time()) {
                return ['success' => false, 'errors' => ['cuenta' => 'Cuenta bloqueada temporalmente. Intenta más tarde.']];
            }
            
            // Verifica si está activo
            if (!$usuario['activo']) {
                return ['success' => false, 'errors' => ['cuenta' => 'Cuenta desactivada']];
            }
            
            // Verifica si está verificado
            if (!$usuario['esta_verificado']) {
                return ['success' => false, 'errors' => ['cuenta' => 'Correo no verificado. Revisa tu bandeja de entrada.']];
            }
            
            // Verifica contraseña
            if (!password_verify($dto->password, $usuario['password_hash'])) {
                // Incrementa intentos fallidos
                $intentosFallidos = ($usuario['intentos_fallidos'] ?? 0) + 1;
                
                if ($intentosFallidos >= $this->config['max_login_attempts']) {
                    $blockedUntil = Helper::addMinutesToNow($this->config['lockout_minutes']);
                    $this->usuarioModel->updateLoginAttempts($usuario['id_usuario'], $intentosFallidos, $blockedUntil);
                    
                    // Registra bloqueo
                    $this->auditModel->create([
                        'usuario_id' => $usuario['id_usuario'],
                        'rol_nombre' => $this->getRolName($usuario['rol_id']),
                        'accion' => 'bloqueo_cuenta',
                        'descripcion' => "Cuenta bloqueada después de {$intentosFallidos} intentos fallidos",
                        'ip_address' => $ipAddress,
                        'user_agent' => $userAgent
                    ]);
                    
                    return ['success' => false, 'errors' => ['cuenta' => 'Cuenta bloqueada por seguridad. Intenta en 15 minutos.']];
                } else {
                    $this->usuarioModel->updateLoginAttempts($usuario['id_usuario'], $intentosFallidos);
                }
                
                // Registra intento fallido
                $this->auditModel->create([
                    'usuario_id' => $usuario['id_usuario'],
                    'rol_nombre' => $this->getRolName($usuario['rol_id']),
                    'accion' => 'login_fallido',
                    'descripcion' => "Intento fallido de login",
                    'ip_address' => $ipAddress,
                    'user_agent' => $userAgent
                ]);
                
                return ['success' => false, 'errors' => ['password' => 'Credenciales inválidas']];
            }

            $passwordChangeRequired = in_array((int)$usuario['rol_id'], [1, 2, 3], true) && empty($usuario['ultimo_acceso']);
            
            // Si llegó aquí, credenciales válidas
            // Verifica si requiere 2FA
            if ($usuario['two_factor_enabled']) {
                // Genera código 2FA temporal
                $code = bin2hex(random_bytes(3)); // 6 caracteres hex
                $this->usuarioTemporalModel->create([
                    'email' => $usuario['email'],
                    'token_validacion' => $code,
                    'fecha_expiracion' => Helper::addMinutesToNow(5),
                    'datos_json' => json_encode([
                        'tipo' => 'verificacion_2fa',
                        'usuario_id' => $usuario['id_usuario'],
                        'session_token' => Helper::generateToken(16)
                    ])
                ]);
                
                return [
                    'success' => true,
                    'requires_2fa' => true,
                    'usuario_id' => $usuario['id_usuario'],
                    'requires_password_change' => $passwordChangeRequired,
                    'message' => 'Verifica tu código 2FA'
                ];
            }
            
            // Login exitoso - crea sesión
            return $this->createSession($usuario, $ipAddress, $userAgent, $passwordChangeRequired);
            
        } catch (Exception $e) {
            Logger::error("Error en login: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al iniciar sesión']];
        }
    }
    
    /**
     * Crea una sesión de usuario
     */
    private function createSession($usuario, $ipAddress, $userAgent, $passwordChangeRequired = false) {
        try {
            // Reinicia intentos fallidos
            $this->usuarioModel->updateLoginAttempts($usuario['id_usuario'], 0);
            
            // Actualiza último acceso
            $this->usuarioModel->updateLastAccess($usuario['id_usuario']);
            
            // Genera JWT
            $jwtPayload = [
                'usuario_id' => $usuario['id_usuario'],
                'email' => $usuario['email'],
                'nombre_completo' => $usuario['nombre_completo'],
                'rol_id' => $usuario['rol_id']
            ];
            
            $jwt = JWT::encode($jwtPayload);
            
            // Genera Refresh Token
            $refreshPayload = [
                'usuario_id' => $usuario['id_usuario'],
                'session_id' => Helper::generateToken(16)
            ];
            
            $refreshToken = JWT::encodeRefreshToken($refreshPayload);
            
            // Guarda sesión
            $config = require __DIR__ . '/../../config/auth.php';
            $expirationTime = date('Y-m-d H:i:s', time() + $config['jwt']['expires_in']);
            
            $this->sessionModel->create([
                'usuario_id' => $usuario['id_usuario'],
                'token_jwt' => $jwt,
                'refresh_token' => $refreshToken,
                'ip_address' => $ipAddress,
                'user_agent' => $userAgent,
                'fecha_expiracion' => $expirationTime
            ]);
            
            // Registra login exitoso
            $this->auditModel->create([
                'usuario_id' => $usuario['id_usuario'],
                'rol_nombre' => $this->getRolName($usuario['rol_id']),
                'accion' => 'login_exitoso',
                'descripcion' => 'Login exitoso',
                'ip_address' => $ipAddress,
                'user_agent' => $userAgent
            ]);
            
            $result = [
                'success' => true,
                'message' => 'Login exitoso',
                'usuario_id' => $usuario['id_usuario'],
                'email' => $usuario['email'],
                'nombre_completo' => $usuario['nombre_completo'],
                'rol_id' => $usuario['rol_id'],
                'access_token' => $jwt,
                'refresh_token' => $refreshToken,
                'token_type' => 'Bearer'
            ];

            if ($passwordChangeRequired) {
                $result['requires_password_change'] = true;
                $result['message'] = 'Login exitoso. Debes cambiar tu contraseña temporal.';
            }

            return $result;
            
        } catch (Exception $e) {
            Logger::error("Error creando sesión: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al crear sesión']];
        }
    }
    
    /**
     * Verifica el email del usuario
     */
    public function verifyEmail($token) {
        try {
            // Verifica firma y expiración del JWT
            require_once __DIR__ . '/../Utils/JWT.php';
            $decoded = JWT::decode($token);
            if (!$decoded || ($decoded['tipo'] ?? '') !== 'verificacion_email') {
                return ['success' => false, 'errors' => ['token' => 'Token inválido o expirado']];
            }

            $usuarioId = $decoded['usuario_id'] ?? null;
            if (!$usuarioId) {
                return ['success' => false, 'errors' => ['token' => 'Token inválido']];
            }

            $tempData = $this->usuarioTemporalModel->findByToken($token);
            if (!$tempData) {
                return ['success' => false, 'errors' => ['token' => 'Token inválido o expirado']];
            }
            
            // Marca como verificado
            $this->usuarioModel->updateVerificationStatus($usuarioId, true);
            
            // Elimina token temporal
            $this->usuarioTemporalModel->delete($tempData['id_temp']);
            
            // Registra auditoría
            $usuario = $this->usuarioModel->findById($usuarioId);
            $this->auditModel->create([
                'usuario_id' => $usuarioId,
                'rol_nombre' => $this->getRolName($usuario['rol_id']),
                'accion' => 'verificacion_email',
                'descripcion' => 'Correo verificado',
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);
            
            return ['success' => true, 'message' => 'Email verificado correctamente'];
            
        } catch (Exception $e) {
            Logger::error("Error verificando email: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al verificar email']];
        }
    }

    /**
     * Verifica el email usando código numérico
     */
    public function verifyEmailCode($email, $code) {
        try {
            $tempData = $this->usuarioTemporalModel->findByEmail($email);
            if (!$tempData) {
                return ['success' => false, 'errors' => ['token' => 'Código inválido o expirado']];
            }

            $datos = json_decode($tempData['datos_json'], true);
            if (!isset($datos['codigo']) || $datos['codigo'] != $code) {
                return ['success' => false, 'errors' => ['code' => 'Código inválido']];
            }

            // Verificar tipo
            if (($datos['tipo'] ?? '') !== 'verificacion_email') {
                return ['success' => false, 'errors' => ['code' => 'Código inválido']];
            }

            $usuarioId = $datos['usuario_id'] ?? null;
            if (!$usuarioId) {
                return ['success' => false, 'errors' => ['code' => 'Datos inválidos']];
            }

            // Marca como verificado
            $this->usuarioModel->updateVerificationStatus($usuarioId, true);

            // Elimina token temporal
            $this->usuarioTemporalModel->delete($tempData['id_temp']);

            // Registra auditoría
            $usuario = $this->usuarioModel->findById($usuarioId);
            $this->auditModel->create([
                'usuario_id' => $usuarioId,
                'rol_nombre' => $this->getRolName($usuario['rol_id']),
                'accion' => 'verificacion_email_codigo',
                'descripcion' => 'Correo verificado mediante código',
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);

            return ['success' => true, 'message' => 'Email verificado correctamente'];

        } catch (Exception $e) {
            Logger::error("Error verificando email por código: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al verificar email']];
        }
    }
    
    /**
     * Reenviá el correo de verificación
     */
    public function resendVerificationEmail($email) {
        try {
            $usuario = $this->usuarioModel->findByEmail($email);
            
            if (!$usuario) {
                return ['success' => false, 'errors' => ['email' => 'Email no encontrado']];
            }
            
            if ($usuario['esta_verificado']) {
                return ['success' => false, 'errors' => ['email' => 'Email ya verificado']];
            }
            
            // Genera nuevo token firmado
            $expirySeconds = Helper::minutesToSeconds($this->config['email_verification_expiration_minutes']);
            require_once __DIR__ . '/../Utils/JWT.php';
            $verificationPayload = ['tipo' => 'verificacion_email', 'email' => $email, 'usuario_id' => $usuario['id_usuario']];
            $token = JWT::encodeWithExpiry($verificationPayload, $expirySeconds);
            $expirationTime = Helper::addMinutesToNow($this->config['email_verification_expiration_minutes']);
            $numericCode = rand(100000, 999999);
            
            // Elimina token anterior si existe
            $oldTemp = $this->usuarioTemporalModel->findByEmail($email);
            if ($oldTemp) {
                $this->usuarioTemporalModel->delete($oldTemp['id_temp']);
            }
            
            // Crea nuevo token
            $this->usuarioTemporalModel->create([
                'email' => $email,
                'token_validacion' => $token,
                'fecha_expiracion' => $expirationTime,
                'datos_json' => json_encode(array_merge($verificationPayload, ['codigo' => $numericCode]))
            ]);

            // Enviar correo con código numérico
            $mailService = new MailService();
            $verificationUrl = rtrim(getenv('FRONTEND_URL'), '/') . "/#/verify-email?token=$token";
            $mailSent = $mailService->sendVerificationEmail($email, $usuario['nombre_completo'], $verificationUrl, $numericCode);
            
            // Registra auditoría
            $this->auditModel->create([
                'usuario_id' => $usuario['id_usuario'],
                'rol_nombre' => $this->getRolName($usuario['rol_id']),
                'accion' => 'reenvio_activacion',
                'descripcion' => 'Link de activación reenviado',
                'ip_address' => Helper::getClientIP(),
                'user_agent' => Helper::getUserAgent()
            ]);
            
            if (!$mailSent) {
                Logger::warning("No se pudo reenviar el correo de verificación a {$email}");
                if (!empty($this->config['app_debug'])) {
                    return [
                        'success' => true,
                        'message' => 'Correo no enviado, pero el código está disponible en desarrollo.',
                        'verification_code' => $numericCode
                    ];
                }
            }

            return ['success' => true, 'message' => 'Correo de verificación reenviado'];
            
        } catch (Exception $e) {
            Logger::error("Error reenviando verificación: " . $e->getMessage());
            return ['success' => false, 'errors' => ['general' => 'Error al reenviar correo']];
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
