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
require_once __DIR__ . '/../src/Services/ReceptionService.php';
require_once __DIR__ . '/../src/Services/HorariosService.php';
require_once __DIR__ . '/../src/Services/ClienteMascotaService.php';
require_once __DIR__ . '/../src/Services/ClienteCitaService.php';
require_once __DIR__ . '/../src/Models/Usuario.php';
require_once __DIR__ . '/../src/Models/Model.php';
require_once __DIR__ . '/../src/Models/Cliente.php';
require_once __DIR__ . '/../src/Services/NotificacionService.php';
require_once __DIR__ . '/../src/Services/GroomerService.php';
require_once __DIR__ . '/../src/Services/DashboardService.php';
require_once __DIR__ . '/../src/Services/InventoryService.php';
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

    // POST /api/auth/verify-code - Verificar email con código numérico
    elseif ($method === 'POST' && $route === '/auth/verify-code') {
        $email = $body['email'] ?? null;
        $code = $body['code'] ?? null;

        if (!$email || !$code) {
            Response::error('Email y código requeridos', 400);
        }

        $service = new AuthService();
        $result = $service->verifyEmailCode($email, $code);

        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error($result['errors']['code'] ?? 'Error', 400, $result['errors']);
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
        RoleGuard::mustBeAdmin(); // Solo administrador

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

        $userModel = new Usuario();
        $userData = $userModel->findById($user['usuario_id']);

        if (!$userData['two_factor_secret']) {
            Response::error('2FA no configurado', 400);
        }

        $service = new TwoFactorService();
        if (!$service->verifyCode($userData['two_factor_secret'], $dto->code)) {
            Response::error('Código 2FA inválido', 401);
        }

        $userModel->update2FA($user['usuario_id'], $userData['two_factor_secret'], true);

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

    // GET /api/admin/dashboard - Resumen real del administrador
    elseif ($method === 'GET' && $route === '/admin/dashboard') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin();

        $service = new DashboardService();
        $result = $service->getAdminDashboard();

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al cargar el dashboard', 400, $result['errors']);
        }
    }

    // GET /api/admin/reportes - Datos para reportes administrativos
    elseif ($method === 'GET' && $route === '/admin/reportes') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin();

        $model = new Model();

        try {
            $ventasMes = $model->fetchOneQuery(
                "SELECT COALESCE(SUM(total), 0) AS total_ventas_mes, COUNT(*) AS cantidad_ventas_mes
                 FROM ventas
                 WHERE MONTH(fecha_venta) = MONTH(NOW())
                   AND YEAR(fecha_venta) = YEAR(NOW())"
            );

            $citasPorEstado = $model->fetchAllQuery(
                "SELECT estado, COUNT(*) AS cantidad
                 FROM citas
                 GROUP BY estado"
            );

            $productosBajoStock = $model->fetchAllQuery(
                "SELECT nombre, stock_actual, stock_minimo
                 FROM productos
                 WHERE stock_actual <= stock_minimo"
            );

            Response::success([
                'ventas_mes' => [
                    'total' => (float)($ventasMes['total_ventas_mes'] ?? 0),
                    'cantidad' => (int)($ventasMes['cantidad_ventas_mes'] ?? 0)
                ],
                'citas_por_estado' => $citasPorEstado ?: [],
                'productos_bajo_stock' => $productosBajoStock ?: []
            ]);
        } catch (Exception $e) {
            Logger::error('Error obteniendo reportes administrativos: ' . $e->getMessage());
            Response::error('Error al obtener reportes administrativos', 400, ['general' => 'Error en la consulta']);
        }
    }

    // GET /api/inventario - Lista de productos e insumos en stock
    elseif ($method === 'GET' && $route === '/inventario') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin();

        $service = new InventoryService();
        $result = $service->getInventario();

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al cargar el inventario', 400, $result['errors']);
        }
    }

    // GET /api/cliente/catalogo - Catálogo de productos activos para clientes
    elseif ($method === 'GET' && $route === '/cliente/catalogo') {
        $user = AuthGuard::protect();
        RoleGuard::protect([4]);

        $service = new InventoryService();
        $result = $service->getInventario();

        if ($result['success']) {
            $productos = array_values(array_filter($result['data'], function ($item) {
                return isset($item['stock_actual']) && intval($item['stock_actual']) > 0;
            }));
            Response::success($productos);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al cargar el catálogo', 400, $result['errors']);
        }
    }

    // GET /api/cliente/mascotas - Mascotas del cliente autenticado
    elseif ($method === 'GET' && $route === '/cliente/mascotas') {
        $user = AuthGuard::protect();
        RoleGuard::protect([4]);

        $service = new ClienteMascotaService();
        $result = $service->getMisMascotas($user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al obtener mascotas', 400, $result['errors']);
        }
    }

    // POST /api/cliente/mascotas - Registrar mascota del cliente autenticado
    elseif ($method === 'POST' && $route === '/cliente/mascotas') {
        $user = AuthGuard::protect();
        RoleGuard::protect([4]);

        $service = new ClienteMascotaService();
        $result = $service->createMascota($user['usuario_id'], $body);

        if ($result['success']) {
            Response::success($result['data'], $result['message'], 201);
        } else {
            Response::validationError($result['errors']);
        }
    }

    // GET /api/cliente/citas - Historial de citas del cliente autenticado
    elseif ($method === 'GET' && $route === '/cliente/citas') {
        $user = AuthGuard::protect();
        RoleGuard::protect([4]);

        $service = new ClienteCitaService();
        $result = $service->getMisCitas($user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al obtener historial de citas', 400, $result['errors']);
        }
    }

    // GET /api/cliente/citas/form-options - Opciones del formulario Solicitar Cita
    elseif ($method === 'GET' && $route === '/cliente/citas/form-options') {
        $user = AuthGuard::protect();
        RoleGuard::protect([4]);

        $service = new ClienteCitaService();
        $result = $service->getFormOptions($user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al cargar opciones del formulario', 400, $result['errors']);
        }
    }

    // POST /api/cliente/citas - Crear solicitud de cita del cliente autenticado
    elseif ($method === 'POST' && $route === '/cliente/citas') {
        $user = AuthGuard::protect();
        RoleGuard::protect([4]);

        $service = new ClienteCitaService();
        $result = $service->createCita($user['usuario_id'], $body);

        if ($result['success']) {
            Response::success($result['data'], $result['message'], 201);
        } else {
            Response::validationError($result['errors']);
        }
    }

    // PATCH /api/cliente/citas/:id/cancelar - Anular cita del cliente autenticado
    elseif ($method === 'PATCH' && preg_match('/^\/cliente\/citas\/([a-zA-Z0-9\-]+)\/cancelar$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::protect([4]);

        $service = new ClienteCitaService();
        $result = $service->cancelarCita($user['usuario_id'], $matches[1], $body['motivo'] ?? '');

        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::validationError($result['errors']);
        }
    }

    // GET /api/cliente/notificaciones - Notificaciones del cliente autenticado
    elseif ($method === 'GET' && $route === '/cliente/notificaciones') {
        $user = AuthGuard::protect();
        RoleGuard::protect([4]);

        $service = new NotificacionService();
        $result = $service->getClienteNotificaciones($user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al obtener notificaciones', 400, $result['errors']);
        }
    }

    // PATCH /api/cliente/mascotas/:id - Editar mascota del cliente autenticado
    elseif ($method === 'PATCH' && preg_match('/^\/cliente\/mascotas\/([a-zA-Z0-9\-]+)$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::protect([4]);

        $service = new ClienteMascotaService();
        $result = $service->updateMascota($user['usuario_id'], $matches[1], $body);

        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::validationError($result['errors']);
        }
    }

    // DELETE /api/cliente/mascotas/:id - Eliminar mascota del cliente autenticado
    elseif ($method === 'DELETE' && preg_match('/^\/cliente\/mascotas\/([a-zA-Z0-9\-]+)$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::protect([4]);

        $service = new ClienteMascotaService();
        $result = $service->deleteMascota($user['usuario_id'], $matches[1]);

        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::validationError($result['errors']);
        }
    }

    // ==================== RUTAS DEL GROOMER ====================

    // GET /api/groomer/citas - Obtener citas asignadas al groomer
    elseif ($method === 'GET' && $route === '/groomer/citas') {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->getCitasDelGroomer($user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], 'Citas obtenidas correctamente');
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['groomer'] ?? 'Error al obtener citas', 400, $result['errors']);
        }
    }

    // GET /api/groomer/citas/:id/ficha - Obtener ficha técnica de una cita
    elseif ($method === 'GET' && preg_match('/^\/groomer\/citas\/([a-zA-Z0-9\-]+)\/ficha$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->getFichaTecnica($matches[1], $user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], 'Ficha obtenida correctamente');
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['cita'] ?? $result['errors']['groomer'] ?? 'Error al obtener ficha', 400, $result['errors']);
        }
    }

    // POST /api/groomer/citas/:id/ficha - Crear nueva ficha técnica
    elseif ($method === 'POST' && preg_match('/^\/groomer\/citas\/([a-zA-Z0-9\-]+)\/ficha$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->createFichaTecnica($matches[1], $body, $user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], $result['message'], 201);
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['cita'] ?? $result['errors']['groomer'] ?? $result['errors']['ficha'] ?? 'Error al crear ficha', 400, $result['errors']);
        }
    }

    // PATCH /api/groomer/citas/:id/ficha - Actualizar ficha técnica
    elseif ($method === 'PATCH' && preg_match('/^\/groomer\/citas\/([a-zA-Z0-9\-]+)\/ficha$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->updateFichaTecnica($matches[1], $body, $user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], $result['message']);
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['cita'] ?? $result['errors']['groomer'] ?? $result['errors']['ficha'] ?? 'Error al actualizar ficha', 400, $result['errors']);
        }
    }

    // GET /api/groomer/fichas-activas - Obtener fichas activas
    elseif ($method === 'GET' && $route === '/groomer/fichas-activas') {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->getFichasActivas($user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], 'Fichas obtenidas correctamente');
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['groomer'] ?? 'Error al obtener fichas', 400, $result['errors']);
        }
    }

    // GET /api/groomer/fichas/:id/checklist - Obtener items del checklist
    elseif ($method === 'GET' && preg_match('/^\/groomer\/fichas\/([a-zA-Z0-9\-]+)\/checklist$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->getChecklistItems($matches[1], $user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], 'Checklist obtenido correctamente');
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['ficha'] ?? $result['errors']['groomer'] ?? 'Error al obtener checklist', 400, $result['errors']);
        }
    }

    // PATCH /api/groomer/checklist/:id - Actualizar item del checklist
    elseif ($method === 'PATCH' && preg_match('/^\/groomer\/checklist\/([a-zA-Z0-9\-]+)$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->updateChecklistItem($matches[1], $body, $user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], $result['message']);
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['tarea'] ?? $result['errors']['groomer'] ?? 'Error al actualizar checklist', 400, $result['errors']);
        }
    }

    // GET /api/groomer/fotos - Obtener fotos del groomer
    elseif ($method === 'GET' && $route === '/groomer/fotos') {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->getFotosDelGroomer($user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], 'Fotos obtenidas correctamente');
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['groomer'] ?? 'Error al obtener fotos', 400, $result['errors']);
        }
    }

    // POST /api/groomer/fotos - Subir foto a una ficha
    elseif ($method === 'POST' && $route === '/groomer/fotos') {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $citaId = $_POST['cita_id'] ?? ($body['cita_id'] ?? null);
        $tipoFoto = $_POST['tipo_foto'] ?? ($body['tipo_foto'] ?? null);
        $descripcion = $_POST['descripcion'] ?? ($body['descripcion'] ?? '');
        $fotoFile = $_FILES['foto'] ?? null;

        if (!$citaId || !$tipoFoto) {
            Response::error('Datos incompletos para la foto', 400, ['cita_id' => 'Falta cita o tipo de foto']);
        }

        $service = new GroomerService();
        $result = $service->createFotoFicha($citaId, $tipoFoto, $descripcion, $fotoFile, $user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], $result['message'], 201);
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['foto'] ?? $result['errors']['tipo_foto'] ?? $result['errors']['cita'] ?? $result['errors']['ficha'] ?? 'Error al guardar foto', 400, $result['errors']);
        }
    }

    // GET /api/groomer/insumos - Obtener insumos usados por el groomer
    elseif ($method === 'GET' && $route === '/groomer/insumos') {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->getInsumosDelGroomer($user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], 'Insumos obtenidos correctamente');
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['groomer'] ?? 'Error al obtener insumos', 400, $result['errors']);
        }
    }

    // GET /api/groomer/productos - Productos disponibles para grooming
    elseif ($method === 'GET' && $route === '/groomer/productos') {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->getProductosGrooming($user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], 'Productos obtenidos correctamente');
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['groomer'] ?? 'Error al obtener productos', 400, $result['errors']);
        }
    }

    // POST /api/groomer/insumos - Registrar insumo usado en una cita
    elseif ($method === 'POST' && $route === '/groomer/insumos') {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $citaId = $body['cita_id'] ?? null;
        $productoId = $body['producto_id'] ?? null;
        $cantidadUsada = $body['cantidad_usada'] ?? null;
        $cantidadDevuelta = $body['cantidad_devuelta'] ?? 0;
        $cantidadDesperdiciada = $body['cantidad_desperdiciada'] ?? 0;
        $observacion = $body['observacion'] ?? '';

        if (!$citaId || !$productoId || $cantidadUsada === null) {
            Response::error('Datos incompletos para registrar insumo', 400, [
                'cita_id' => !$citaId ? 'Falta cita' : null,
                'producto_id' => !$productoId ? 'Falta producto' : null,
                'cantidad_usada' => $cantidadUsada === null ? 'Falta cantidad' : null,
            ]);
        }

        $service = new GroomerService();
        $result = $service->createInsumoCita($citaId, $productoId, [
            'cantidad_usada' => $cantidadUsada,
            'cantidad_devuelta' => $cantidadDevuelta,
            'cantidad_desperdiciada' => $cantidadDesperdiciada,
            'observacion' => $observacion,
        ], $user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], $result['message'], 201);
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['producto'] ?? $result['errors']['cantidad_usada'] ?? $result['errors']['cita'] ?? $result['errors']['groomer'] ?? 'Error al registrar insumo', 400, $result['errors']);
        }
    }

    // PATCH /api/groomer/citas/:id/cerrar - Cerrar servicio y generar notificación
    elseif ($method === 'PATCH' && preg_match('/^\/groomer\/citas\/([a-zA-Z0-9\-]+)\/cerrar$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::protect([3]); // Solo groomer

        $service = new GroomerService();
        $result = $service->closeService($matches[1], $user['usuario_id']);

        if ($result['success']) {
            Response::success($result['data'], $result['message']);
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['estado'] ?? $result['errors']['checklist'] ?? $result['errors']['cita'] ?? $result['errors']['groomer'] ?? 'Error al cerrar el servicio', 400, $result['errors']);
        }
    }

    // GET /api/recepcion/citas - Listar citas para recepción
    elseif ($method === 'GET' && $route === '/recepcion/citas') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new ReceptionService();
        $result = $service->getCitas();

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al obtener citas', 400, $result['errors']);
        }
    }

    // GET /api/recepcion/citas/form-options - Opciones para crear cita
    elseif ($method === 'GET' && $route === '/recepcion/citas/form-options') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new ReceptionService();
        $result = $service->getFormOptions();

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al obtener opciones', 400, $result['errors']);
        }
    }

    // GET /api/recepcion/clientes - Listar todos los clientes
    elseif ($method === 'GET' && $route === '/recepcion/clientes') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new ReceptionService();
        $result = $service->getAllClientes();

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al obtener clientes', 400, $result['errors']);
        }
    }

    // GET /api/recepcion/clientes/:id/mascotas - Mascotas de un cliente
    elseif ($method === 'GET' && preg_match('/^\/recepcion\/clientes\/([a-zA-Z0-9\-]+)\/mascotas$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new ReceptionService();
        $result = $service->getMascotasByCliente($matches[1]);

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al obtener mascotas', 400, $result['errors']);
        }
    }

    // POST /api/recepcion/clientes - Registrar cliente desde recepción
    elseif ($method === 'POST' && $route === '/recepcion/clientes') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $nombreCompleto = trim($body['nombre_completo'] ?? '');
        $email = trim($body['email'] ?? '');
        $telefono = trim($body['telefono'] ?? '');
        $ci = trim($body['ci'] ?? '');
        $direccionFisica = trim($body['direccion_fisica'] ?? '');

        $errors = [];
        if ($nombreCompleto === '') {
            $errors['nombre_completo'] = 'El nombre completo es requerido';
        }
        if ($email === '' || !Helper::isValidEmail($email)) {
            $errors['email'] = 'El email es inválido';
        }
        if ($telefono === '') {
            $errors['telefono'] = 'El teléfono es requerido';
        }
        if ($ci === '') {
            $errors['ci'] = 'La CI es requerida';
        }
        if ($direccionFisica === '') {
            $errors['direccion_fisica'] = 'La dirección es requerida';
        }

        if (!empty($errors)) {
            Response::validationError($errors);
        }

        $model = new Model();
        $existingUser = $model->fetchOneQuery('SELECT id_usuario FROM usuarios WHERE email = ? LIMIT 1', 's', [$email]);
        if ($existingUser) {
            Response::validationError(['email' => 'El email ya está registrado']);
        }

        $model->beginTransaction();

        try {
            $usuarioId = Helper::generateUUID();
            $passwordHash = Helper::hashPassword(Helper::generateToken(16));

            $model->runQuery(
                'INSERT INTO usuarios (id_usuario, rol_id, nombre_completo, email, telefono, ci, direccion_fisica, password_hash, esta_verificado, activo, fecha_registro) VALUES (?, 4, ?, ?, ?, ?, ?, ?, 1, 1, NOW())',
                'sssssss',
                [$usuarioId, $nombreCompleto, $email, $telefono, $ci, $direccionFisica, $passwordHash]
            );

            $idCliente = Helper::generateUUID();
            $model->runQuery(
                'INSERT INTO clientes (id_cliente, usuario_id, preferencias_notificacion, horarios_preferidos) VALUES (?, ?, ?, ?)',
                'ssss',
                [$idCliente, $usuarioId, json_encode(['email', 'sms']), json_encode(['mañana', 'tarde'])]
            );

            $model->commit();
            Response::success(['id_usuario' => $usuarioId, 'id_cliente' => $idCliente], 'Cliente creado correctamente', 201);
        } catch (Exception $e) {
            $model->rollback();
            Logger::error('Error creando cliente de recepción: ' . $e->getMessage());
            Response::error('Error al crear cliente', 400, ['general' => 'Error al crear cliente']);
        }
    }

    // POST /api/recepcion/mascotas - Registrar mascota desde recepción
    elseif ($method === 'POST' && $route === '/recepcion/mascotas') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $clienteUsuarioId = trim($body['cliente_id'] ?? '');
        $nombre = trim($body['nombre'] ?? '');
        $especie = trim($body['especie'] ?? '');
        $raza = trim($body['raza'] ?? '');
        $tamano = trim($body['tamano'] ?? '');

        $errors = [];
        if ($clienteUsuarioId === '') {
            $errors['cliente_id'] = 'El cliente es requerido';
        }
        if ($nombre === '') {
            $errors['nombre'] = 'El nombre de la mascota es requerido';
        }
        if ($especie === '') {
            $errors['especie'] = 'La especie es requerida';
        }
        if ($raza === '') {
            $errors['raza'] = 'La raza es requerida';
        }
        if ($tamano === '') {
            $errors['tamano'] = 'El tamaño es requerido';
        }

        if (!empty($errors)) {
            Response::validationError($errors);
        }

        $model = new Model();
        $cliente = $model->fetchOneQuery('SELECT id_cliente FROM clientes WHERE usuario_id = ? LIMIT 1', 's', [$clienteUsuarioId]);

        if (!$cliente) {
            Response::validationError(['cliente_id' => 'Cliente no encontrado']);
        }

        $model->beginTransaction();

        try {
            $mascotaId = Helper::generateUUID();

            $model->runQuery(
                'INSERT INTO mascotas (id_mascota, propietario_id, nombre, especie, raza, fecha_nacimiento, peso_actual, restricciones_medicas, alergias, temperamento, observaciones_comportamiento, vacunas_al_dia) VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, NULL, ?, 1)',
                'ssssss',
                [$mascotaId, $clienteUsuarioId, $nombre, $especie, $raza, 'Tamaño: ' . $tamano]
            );

            $model->runQuery(
                'INSERT INTO mascota_dueno (mascota_id, usuario_id, es_principal) VALUES (?, ?, 1)',
                'ss',
                [$mascotaId, $clienteUsuarioId]
            );

            $model->commit();
            Response::success(['id_mascota' => $mascotaId], 'Mascota creada correctamente', 201);
        } catch (Exception $e) {
            $model->rollback();
            Logger::error('Error creando mascota de recepción: ' . $e->getMessage());
            Response::error('Error al crear mascota', 400, ['general' => 'Error al crear mascota']);
        }
    }

    // POST /api/recepcion/citas - Crear cita desde recepción/administración
    elseif ($method === 'POST' && $route === '/recepcion/citas') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new ReceptionService();
        $result = $service->createCita($user['usuario_id'], $body);

        if ($result['success']) {
            Response::success($result['data'], $result['message'], 201);
        } else {
            Response::validationError($result['errors']);
        }
    }

    // POST /api/recepcion/pagos - Registrar pago de una cita
    elseif ($method === 'POST' && $route === '/recepcion/pagos') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new ReceptionService();
        $result = $service->createPago($user['usuario_id'], $body);

        if ($result['success']) {
            Response::success($result['data'], $result['message'], 201);
        } else {
            Response::validationError($result['errors']);
        }
    }

    // GET /api/recepcion/pagos - Listado de pagos y facturas de recepción
    elseif ($method === 'GET' && $route === '/recepcion/pagos') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        try {
            $model = new Model();
            $pagos = $model->fetchAllQuery(
                "SELECT
                    p.id_pago,
                    p.numero_factura,
                    p.monto AS pago_monto,
                    p.referencia_transaccion,
                    p.estado_pago,
                    p.metodo_pago AS pago_metodo,
                    p.fecha_pago,
                    f.id_factura,
                    f.estado_factura,
                    f.metodo_pago AS factura_metodo,
                    f.total AS factura_total,
                    f.fecha_emision AS factura_fecha_emision,
                    c.id_cita,
                    c.fecha_hora_inicio AS cita_fecha,
                    c.estado AS cita_estado,
                    s.id_servicio,
                    s.nombre_servicio AS servicio_nombre,
                    u.id_usuario AS cliente_usuario_id,
                    u.nombre_completo AS cliente_nombre,
                    u.email AS cliente_email,
                    u.telefono AS cliente_telefono
                FROM pagos p
                LEFT JOIN facturas f ON f.numero_factura = p.numero_factura
                LEFT JOIN citas c ON c.id_cita = f.cita_id
                LEFT JOIN servicios s ON s.id_servicio = c.servicio_id
                LEFT JOIN usuarios u ON u.id_usuario = c.cliente_id
                ORDER BY p.fecha_pago DESC, p.id_pago DESC"
            );

            Response::success($pagos);
        } catch (Exception $e) {
            Logger::error('Error obteniendo pagos de recepción: ' . $e->getMessage());
            Response::error('Error al obtener pagos', 500);
        }
    }

    // GET /api/recepcion/pagos/:id - Detalle de pago, factura y venta
    elseif ($method === 'GET' && preg_match('#^/recepcion/pagos/([^/]+)$#', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $pagoId = $matches[1];
        $model = new Model();

        $sql = "SELECT
                    p.id_pago,
                    p.numero_factura,
                    p.monto AS pago_monto,
                    p.referencia_transaccion,
                    p.estado_pago,
                    p.metodo_pago AS pago_metodo,
                    p.fecha_pago,
                    f.id_factura,
                    f.fecha_emision AS factura_fecha_emision,
                    f.estado_factura,
                    f.metodo_pago AS factura_metodo,
                    f.total AS factura_total,
                    v.id_venta,
                    v.total AS venta_total,
                    v.metodo_pago AS venta_metodo,
                    v.fecha_venta,
                    c.id_cita,
                    c.fecha_hora_inicio AS cita_fecha,
                    c.estado AS cita_estado,
                    s.id_servicio,
                    s.nombre_servicio AS servicio_nombre,
                    s.precio_base AS servicio_precio,
                    u.id_usuario AS cliente_usuario_id,
                    u.nombre_completo AS cliente_nombre,
                    u.email AS cliente_email,
                    u.telefono AS cliente_telefono
                FROM pagos p
                LEFT JOIN facturas f ON f.numero_factura = p.numero_factura
                LEFT JOIN ventas v ON v.cita_id = f.cita_id
                LEFT JOIN citas c ON c.id_cita = f.cita_id
                LEFT JOIN servicios s ON s.id_servicio = c.servicio_id
                LEFT JOIN usuarios u ON u.id_usuario = c.cliente_id
                WHERE p.id_pago = ?
                LIMIT 1";

        $pago = $model->fetchOneQuery($sql, 's', [$pagoId]);

        if (!$pago) {
            Response::error('Pago no encontrado', 404);
        }

        Response::success($pago);
    }

    // GET /api/horarios/disponibilidad - Listar horario semanal por groomer
    elseif ($method === 'GET' && $route === '/horarios/disponibilidad') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new HorariosService();
        $result = $service->getDisponibilidad();

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al obtener horarios', 400, $result['errors']);
        }
    }

    // GET /api/horarios/groomers - Listar groomers activos para dropdowns
    elseif ($method === 'GET' && $route === '/horarios/groomers') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new HorariosService();
        $result = $service->getGroomers();

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al obtener groomers', 400, $result['errors']);
        }
    }

    // POST /api/horarios/disponibilidad - Crear horario de groomer
    elseif ($method === 'POST' && $route === '/horarios/disponibilidad') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new HorariosService();
        $result = $service->createDisponibilidad($body);

        if ($result['success']) {
            Response::success($result['data'], $result['message'], 201);
        } else {
            Response::validationError($result['errors']);
        }
    }

    // PATCH /api/horarios/disponibilidad/:id - Actualizar horario de groomer
    elseif ($method === 'PATCH' && preg_match('/^\/horarios\/disponibilidad\/([a-zA-Z0-9\-]+)$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new HorariosService();
        $result = $service->updateDisponibilidad($matches[1], $body);

        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::validationError($result['errors']);
        }
    }

    // GET /api/horarios/bloqueos - Listar bloqueos de agenda
    elseif ($method === 'GET' && $route === '/horarios/bloqueos') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new HorariosService();
        $result = $service->getBloqueos();

        if ($result['success']) {
            Response::success($result['data']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al obtener bloqueos', 400, $result['errors']);
        }
    }

    // POST /api/horarios/bloqueos - Crear bloqueo de agenda
    elseif ($method === 'POST' && $route === '/horarios/bloqueos') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $service = new HorariosService();
        $result = $service->createBloqueo($body);

        if ($result['success']) {
            Response::success($result['data'], $result['message'], 201);
        } else {
            Response::validationError($result['errors']);
        }
    }

    // PATCH /api/recepcion/citas/:id/(confirm|cancel)
    elseif ($method === 'PATCH' && preg_match('/^\/recepcion\/citas\/([a-zA-Z0-9\-]+)\/(confirm|cancel)$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $citaId = $matches[1];
        $nuevoEstado = $matches[2] === 'confirm' ? 'Confirmada' : 'Cancelada';

        $service = new ReceptionService();
        $result = $service->updateCitaEstado($citaId, $nuevoEstado);

        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error($result['errors']['general'] ?? 'Error al actualizar cita', 400, $result['errors']);
        }
    }

    // PATCH /api/recepcion/citas/:id/reprogramar - Reprogramar cita
    elseif ($method === 'PATCH' && preg_match('/^\/recepcion\/citas\/([a-zA-Z0-9\-]+)\/reprogramar$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdminOrRecepcion();

        $nuevaFechaHoraInicio = $body['nueva_fecha_hora_inicio'] ?? ($body['fecha_hora_inicio'] ?? null);

        if (!$nuevaFechaHoraInicio) {
            Response::error('Fecha y hora requeridas', 400, ['fecha_hora_inicio' => 'La nueva fecha y hora es requerida']);
        }

        $service = new ReceptionService();
        $result = $service->reprogramarCita($matches[1], $nuevaFechaHoraInicio);

        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error($result['errors']['general'] ?? $result['errors']['cita'] ?? $result['errors']['fecha_hora_inicio'] ?? 'Error al reprogramar cita', 400, $result['errors']);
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

    // PATCH /api/users/:id - Editar empleado (admin only)
    elseif ($method === 'PATCH' && preg_match('/^\/users\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin();

        $usuarioId = $matches[1];

        $service = new UserService();
        $result = $service->updateStaff($usuarioId, $body, $user['usuario_id']);

        if ($result['success']) {
            Response::success(null, $result['message']);
        } else {
            Response::error('Error', 400, $result['errors']);
        }
    }

    // PATCH /api/users/:id/status - Cambiar estado de usuario
    elseif ($method === 'PATCH' && preg_match('/^\/users\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})\/status$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin(); // Solo administrador puede cambiar estado

        $usuarioId = $matches[1];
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

    // ==================== RUTAS DE CONFIGURACIÓN DE PRECIOS ====================

    // GET /api/admin/servicios - Listar todos los servicios
    elseif ($method === 'GET' && $route === '/admin/servicios') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin();

        $model = new Model();

        try {
            $servicios = $model->fetchAllQuery(
                "SELECT id_servicio,
                        nombre_servicio AS nombre,
                        descripcion,
                        duracion_base_minutos AS duracion_minutos,
                        precio_base AS precio,
                        activo
                 FROM servicios
                 ORDER BY nombre_servicio ASC"
            );

            Response::success($servicios ?: []);
        } catch (Exception $e) {
            Logger::error('Error obteniendo servicios: ' . $e->getMessage());
            Response::error('Error al obtener servicios', 500);
        }
    }

    // POST /api/admin/servicios - Crear nuevo servicio
    elseif ($method === 'POST' && $route === '/admin/servicios') {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin();

        $nombre = trim($body['nombre'] ?? '');
        $descripcion = trim($body['descripcion'] ?? '');
        $duracion = intval($body['duracion_minutos'] ?? 0);
        $precio = floatval($body['precio'] ?? 0);

        if (!$nombre || $duracion <= 0 || $precio <= 0) {
            Response::error('Datos incompletos o inválidos', 400, [
                'nombre' => !$nombre ? 'Nombre requerido' : null,
                'duracion_minutos' => $duracion <= 0 ? 'Duración debe ser mayor a 0' : null,
                'precio' => $precio <= 0 ? 'Precio debe ser mayor a 0' : null
            ]);
        }

        $model = new Model();

        try {
            $success = $model->runQuery(
                "INSERT INTO servicios (nombre_servicio, descripcion, duracion_base_minutos, precio_base, activo)
                 VALUES (?, ?, ?, ?, 1)",
                'ssid',
                [$nombre, $descripcion, $duracion, $precio]
            );

            if ($success) {
                Response::success(['message' => 'Servicio creado correctamente'], 'Servicio creado correctamente', 201);
            } else {
                Response::error('Error al crear servicio', 500);
            }
        } catch (Exception $e) {
            Logger::error('Error creando servicio: ' . $e->getMessage());
            Response::error('Error al crear servicio', 500);
        }
    }

    // PATCH /api/admin/servicios/:id - Actualizar servicio
    elseif ($method === 'PATCH' && preg_match('/^\/admin\/servicios\/([^\/]+)$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin();

        $id_servicio = $matches[1];
        $nombre = isset($body['nombre']) ? trim($body['nombre']) : null;
        $descripcion = isset($body['descripcion']) ? trim($body['descripcion']) : null;
        $duracion = isset($body['duracion_minutos']) ? intval($body['duracion_minutos']) : null;
        $precio = isset($body['precio']) ? floatval($body['precio']) : null;

        $model = new Model();

        try {
            // Verificar que el servicio existe
            $servicio = $model->fetchOneQuery(
                "SELECT id_servicio FROM servicios WHERE id_servicio = ?",
                's',
                [$id_servicio]
            );

            if (!$servicio) {
                Response::error('Servicio no encontrado', 404);
            }

            // Actualizar campos proporcionados
            $fields = [];
            $types = '';
            $params = [];

            if ($nombre !== null) {
                if (!$nombre) {
                    Response::error('Nombre no puede estar vacío', 400);
                }
                $fields[] = 'nombre_servicio = ?';
                $types .= 's';
                $params[] = $nombre;
            }

            if ($descripcion !== null) {
                $fields[] = 'descripcion = ?';
                $types .= 's';
                $params[] = $descripcion;
            }

            if ($duracion !== null) {
                if ($duracion <= 0) {
                    Response::error('Duración debe ser mayor a 0', 400);
                }
                $fields[] = 'duracion_base_minutos = ?';
                $types .= 'i';
                $params[] = $duracion;
            }

            if ($precio !== null) {
                if ($precio <= 0) {
                    Response::error('Precio debe ser mayor a 0', 400);
                }
                $fields[] = 'precio_base = ?';
                $types .= 'd';
                $params[] = $precio;
            }

            if (empty($fields)) {
                Response::error('No hay campos para actualizar', 400);
            }

            $types .= 's'; // Para el WHERE
            $params[] = $id_servicio;

            $sql = "UPDATE servicios SET " . implode(', ', $fields) . " WHERE id_servicio = ?";

            $success = $model->runQuery($sql, $types, $params);

            if ($success) {
                Response::success(null, 'Servicio actualizado correctamente');
            } else {
                Response::error('Error al actualizar servicio', 500);
            }
        } catch (Exception $e) {
            Logger::error('Error actualizando servicio: ' . $e->getMessage());
            Response::error('Error al actualizar servicio', 500);
        }
    }

    // PATCH /api/admin/servicios/:id/estado - Cambiar estado activo/inactivo
    elseif ($method === 'PATCH' && preg_match('/^\/admin\/servicios\/([^\/]+)\/estado$/', $route, $matches)) {
        $user = AuthGuard::protect();
        RoleGuard::mustBeAdmin();

        $id_servicio = $matches[1];
        $activo = isset($body['activo']) ? (bool)$body['activo'] : null;

        if ($activo === null) {
            Response::error('Campo "activo" requerido', 400);
        }

        $model = new Model();

        try {
            // Verificar que el servicio existe
            $servicio = $model->fetchOneQuery(
                "SELECT id_servicio FROM servicios WHERE id_servicio = ?",
                's',
                [$id_servicio]
            );

            if (!$servicio) {
                Response::error('Servicio no encontrado', 404);
            }

            $success = $model->runQuery(
                "UPDATE servicios SET activo = ? WHERE id_servicio = ?",
                'is',
                [$activo ? 1 : 0, $id_servicio]
            );

            if ($success) {
                Response::success(null, 'Estado del servicio actualizado correctamente');
            } else {
                Response::error('Error al actualizar estado', 500);
            }
        } catch (Exception $e) {
            Logger::error('Error actualizando estado del servicio: ' . $e->getMessage());
            Response::error('Error al actualizar estado', 500);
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
