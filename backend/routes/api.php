<?php
/**
 * Rutas de API
 * Router principal que maneja todas las peticiones
 */

// Carga todos los servicios y controladores
require_once __DIR__ . '/../src/Services/AuthService.php';
require_once __DIR__ . '/../src/Services/PasswordService.php';
require_once __DIR__ . '/../src/Services/SessionService.php';
require_once __DIR__ . '/../src/Services/UserService.php';
require_once __DIR__ . '/../src/Services/TwoFactorService.php';
require_once __DIR__ . '/../src/DTOs/RegisterDTO.php';
require_once __DIR__ . '/../src/DTOs/LoginDTO.php';
require_once __DIR__ . '/../src/DTOs/VerifyEmailDTO.php';
require_once __DIR__ . '/../src/DTOs/PasswordDTO.php';
require_once __DIR__ . '/../src/DTOs/ChangePasswordDTO.php';
require_once __DIR__ . '/../src/DTOs/2FADTO.php';
require_once __DIR__ . '/../src/DTOs/CreateStaffDTO.php';

// Obtiene la ruta y método
$method = Helper::getMethod();
$route = Helper::getRoute();
$body = Helper::getBody();

try {
    // ==================== RUTAS DE AUTENTICACIÓN ====================
    
    // POST /api/auth/register - Registro de cliente
    if ($method === 'POST' && $route === '/auth/register') {
        $dto = new RegisterDTO($body);
        $service = new AuthService();
        $result = $service->registerClient($dto);
        
        if ($result['success']) {
            Response::success($result, $result['message'], 201);
        } else {
            Response::validationError($result['errors']);
        }
    }
    
    // POST /api/auth/login - Login
    elseif ($method === 'POST' && $route === '/auth/login') {
        $dto = new LoginDTO($body);
        $service = new AuthService();
        $result = $service->login($dto, Helper::getClientIP(), Helper::getUserAgent());
        
        if ($result['success']) {
            Response::success($result, $result['message']);
        } else {
            Response::error($result['errors']['email'] ?? $result['errors']['password'] ?? $result['errors']['cuenta'] ?? 'Error de login', 401, $result['errors']);
        }
    }
    
    // POST /api/auth/refresh - Renovar token
    elseif ($method === 'POST' && $route === '/auth/refresh') {
        $refreshToken = $body['refresh_token'] ?? null;
        
        if (!$refreshToken) {
            Response::error('Refresh token requerido', 400);
        }
        
        $service = new SessionService();
        $result = $service->refreshToken($refreshToken);
        
        if ($result['success']) {
            Response::success($result, 'Token renovado');
        } else {
            Response::error($result['errors']['token'] ?? 'Error al renovar token', 401, $result['errors']);
        }
    }
    
    // POST /api/auth/logout - Cerrar sesión
    elseif ($method === 'POST' && $route === '/auth/logout') {
        $user = AuthGuard::protect();
        $service = new SessionService();
        $result = $service->logout($user['usuario_id']);
        
        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error('Error al cerrar sesión', 400, $result['errors']);
        }
    }
    
    // GET /api/auth/verify-email - Verificar email
    elseif ($method === 'GET' && strpos($route, '/auth/verify-email') === 0) {
        $token = $_GET['token'] ?? null;
        
        if (!$token) {
            Response::error('Token requerido', 400);
        }
        
        $dto = new VerifyEmailDTO(['token' => $token]);
        $errors = $dto->validate();
        if (!empty($errors)) {
            Response::validationError($errors);
        }
        
        $service = new AuthService();
        $result = $service->verifyEmail($token);
        
        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error($result['errors']['token'] ?? 'Error', 400, $result['errors']);
        }
    }
    
    // POST /api/auth/resend-verification - Reenviar verificación
    elseif ($method === 'POST' && $route === '/auth/resend-verification') {
        $email = $body['email'] ?? null;
        
        if (!$email) {
            Response::error('Email requerido', 400);
        }
        
        $service = new AuthService();
        $result = $service->resendVerificationEmail($email);
        
        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error('Error', 400, $result['errors']);
        }
    }
    
    // POST /api/auth/forgot-password - Solicitar recuperación
    elseif ($method === 'POST' && $route === '/auth/forgot-password') {
        $email = $body['email'] ?? null;
        
        if (!$email) {
            Response::error('Email requerido', 400);
        }
        
        $service = new PasswordService();
        $result = $service->requestPasswordReset($email);
        
        Response::success(null, $result['message']);
    }
    
    // POST /api/auth/reset-password - Reestablecer contraseña
    elseif ($method === 'POST' && $route === '/auth/reset-password') {
        $dto = new ResetPasswordDTO($body);
        $errors = $dto->validate();
        if (!empty($errors)) {
            Response::validationError($errors);
        }
        
        $service = new PasswordService();
        $result = $service->resetPassword($dto);
        
        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error('Error', 400, $result['errors']);
        }
    }
    
    // POST /api/auth/change-password - Cambiar contraseña
    elseif ($method === 'POST' && $route === '/auth/change-password') {
        $user = AuthGuard::protect();
        $dto = new ChangePasswordDTO($body);
        $errors = $dto->validate();
        if (!empty($errors)) {
            Response::validationError($errors);
        }
        
        $service = new PasswordService();
        $result = $service->changePassword($user['usuario_id'], $dto);
        
        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error('Error', 400, $result['errors']);
        }
    }
    
    // POST /api/auth/2fa/setup - Configurar 2FA
    elseif ($method === 'POST' && $route === '/auth/2fa/setup') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin(); // Solo administrador puede usar 2FA
        
        $service = new TwoFactorService();
        $secret = $service->generateSecret();
        $qrData = $service->generateQRCode($user['email'], $secret);
        
        Response::success([
            'secret' => $secret,
            'qr_code_url' => $qrData['qr_code_url'],
            'uri' => $qrData['uri']
        ], 'Configuración de 2FA iniciada');
    }
    
    // POST /api/auth/2fa/verify - Verificar código 2FA
    elseif ($method === 'POST' && $route === '/auth/2fa/verify') {
        $user = AuthGuard::protect();
        $dto = new Verify2FADTO($body);
        $errors = $dto->validate();
        if (!empty($errors)) {
            Response::validationError($errors);
        }
        
        // Obtiene el usuario para verificar el secret
        $userModel = new Usuario();
        $userData = $userModel->findById($user['usuario_id']);
        
        if (!$userData['two_factor_secret']) {
            Response::error('2FA no configurado', 400);
        }
        
        $service = new TwoFactorService();
        if (!$service->verifyCode($userData['two_factor_secret'], $dto->code)) {
            Response::error('Código 2FA inválido', 401);
        }
        
        // Activa 2FA
        $userModel->update2FA($user['usuario_id'], $userData['two_factor_secret'], true);
        
        // Registra auditoría
        $auditModel = new AuditLog();
        $auditModel->create([
            'usuario_id' => $user['usuario_id'],
            'rol_nombre' => 'administrador',
            'accion' => 'activacion_2fa',
            'descripcion' => '2FA activado',
            'ip_address' => Helper::getClientIP(),
            'user_agent' => Helper::getUserAgent()
        ]);
        
        Response::success(null, '2FA activado correctamente');
    }
    
    // ==================== RUTAS DE USUARIOS ====================
    
    // GET /api/users/me - Obtener datos del usuario autenticado
    elseif ($method === 'GET' && $route === '/users/me') {
        $user = AuthGuard::protect();
        $service = new UserService();
        $result = $service->getUserById($user['usuario_id']);
        
        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::notFound();
        }
    }
    
    // PATCH /api/users/me - Actualizar perfil
    elseif ($method === 'PATCH' && $route === '/users/me') {
        $user = AuthGuard::protect();
        $service = new UserService();
        $result = $service->updateProfile($user['usuario_id'], $body);
        
        if ($result['success']) {
            Response::success($result['data'], $result['message']);
        } else {
            Response::error('Error', 400, $result['errors']);
        }
    }
    
    // POST /api/users/create-staff - Crear personal
    elseif ($method === 'POST' && $route === '/users/create-staff') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin(); // Solo administrador puede crear staff
        
        $dto = new CreateStaffDTO($body);
        $service = new UserService();
        $result = $service->createStaff($dto, $user['usuario_id']);
        
        if ($result['success']) {
            Response::success($result, $result['message'], 201);
        } else {
            Response::validationError($result['errors']);
        }
    }
    
    // GET /api/users - Obtener todos los usuarios (admin only)
    elseif ($method === 'GET' && $route === '/users') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin(); // Solo administrador puede listar usuarios
        
        $rolFilter = $_GET['rol'] ?? null;
        $service = new UserService();
        $result = $service->getAllUsers($rolFilter);
        
        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error('Error', 400, $result['errors']);
        }
    }
    
    // PATCH /api/users/:id/status - Cambiar estado de usuario
    elseif ($method === 'PATCH' && preg_match('/^\/users\/(\d+)\/status$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin(); // Solo administrador puede cambiar estado
        
        $usuarioId = intval($matches[1]);
        $activo = $body['activo'] ?? false;
        
        $service = new UserService();
        $result = $service->changeUserStatus($usuarioId, $activo, $user['usuario_id']);
        
        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error('Error', 400, $result['errors']);
        }
    }
    
    // ==================== RUTAS DE SESIONES ====================
    
    // GET /api/sessions/me - Obtener sesiones activas
    elseif ($method === 'GET' && $route === '/sessions/me') {
        $user = AuthGuard::protect();
        $service = new SessionService();
        $result = $service->getActiveSessions($user['usuario_id']);
        
        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error('Error', 400, $result['errors']);
        }
    }
    
    // DELETE /api/sessions/:id - Eliminar una sesión
    elseif ($method === 'DELETE' && preg_match('/^\/sessions\/(\d+)$/', $route, $matches)) {
        $user = AuthGuard::protect();
        $sessionId = intval($matches[1]);
        
        $service = new SessionService();
        $result = $service->removeSession($sessionId);
        
        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error('Error', 400, $result['errors']);
        }
    }
    
    // ==================== RUTA NO ENCONTRADA ====================
    
    else {
        Response::notFound('Ruta no encontrada');
    }
    
} catch (Exception $e) {
    Logger::error("Error en ruta: " . $e->getMessage());
    Response::serverError();
}
