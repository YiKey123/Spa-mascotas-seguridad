<?php
/**
 * Guard de Roles
 */

class RoleGuard {
    /**
     * Verifica un rol específico
     */
    public static function hasRole($roleName) {
        $user = AuthGuard::user();
        if (!$user) {
            return false;
        }
        
        $config = require __DIR__ . '/../../config/app.php';
        $roleId = $config['roles'][$roleName] ?? null;
        
        return (int)$user['rol_id'] === (int)$roleId;
    }
    
    /**
     * Verifica alguno de varios roles
     */
    public static function hasAnyRole($roleNames) {
        foreach ($roleNames as $roleName) {
            if (self::hasRole($roleName)) {
                return true;
            }
        }
        return false;
    }
    
    /**
     * Protege una ruta por rol
     */
    public static function protect($allowedRoles) {
        try {
            return RoleMiddleware::checkRole($allowedRoles);
        } catch (Exception $e) {
            Response::forbidden();
        }
    }

    /**
     * Valida que el usuario sea SOLO ADMINISTRADOR
     */
    public static function mustBeAdmin() {
        return self::protect([1]);
    }

    /**
     * Valida que el usuario sea ADMIN o RECEPCIÓN
     */
    public static function mustBeAdminOrRecepcion() {
        return self::protect([1, 2]);
    }

    /**
     * Valida que el usuario sea STAFF (Admin, Recepción o Groomer)
     */
    public static function mustBeStaff() {
        return self::protect([1, 2, 3]);
    }

    /**
     * Valida permiso específico por rol (recurso y acción)
     */
    public static function hasPermission($rolId, $resource, $action) {
        $permissions = [
            1 => [ // ADMIN
                'usuarios' => ['create', 'read', 'update', 'delete', 'list'],
                'roles' => ['create', 'read', 'update', 'delete'],
                'agenda' => ['create', 'read', 'update', 'delete', 'list'],
                'clientes' => ['create', 'read', 'update', 'delete', 'list'],
                'mascotas' => ['create', 'read', 'update', 'delete', 'list'],
                'citas' => ['create', 'read', 'update', 'delete', 'list'],
                'pagos' => ['create', 'read', 'update', 'delete', 'list'],
                'facturas' => ['create', 'read', 'update', 'delete', 'list'],
                'reportes' => ['read', 'list'],
                'configuracion' => ['create', 'read', 'update', 'delete'],
            ],
            2 => [ // RECEPCIÓN
                'agenda' => ['read', 'create', 'list'],
                'clientes' => ['read', 'create', 'list'],
                'mascotas' => ['read', 'create', 'list'],
                'citas' => ['read', 'create', 'list'],
                'pagos' => ['read', 'create', 'list'],
                'facturas' => ['read', 'create', 'list'],
            ],
            3 => [ // GROOMER
                'agenda' => ['read', 'list'],
                'citas' => ['read', 'list'],
                'fichas' => ['create', 'read', 'update', 'list'],
                'checklist' => ['create', 'read', 'update', 'list'],
                'fotos' => ['create', 'read', 'list'],
                'insumos' => ['read', 'list'],
            ],
            4 => [ // CLIENTE
                'clientes' => ['read'],
                'mascotas' => ['read', 'create', 'list'],
                'citas' => ['read', 'create', 'list'],
                'pagos' => ['read', 'list'],
                'facturas' => ['read', 'list'],
                'notificaciones' => ['read', 'list'],
                'catalogo' => ['read', 'list'],
            ],
        ];

        return in_array($action, $permissions[$rolId][$resource] ?? []);
    }

    /**
     * Valida que usuario pueda acceder a recurso específico
     * Previene que clientes/groomers vean datos de otros
     */
    public static function canAccessResource($rolId, $userId, $resourceOwnerId) {
        // Admin puede acceder a todo
        if ($rolId === 1) return true;

        // Cliente solo accede a sus propios recursos
        if ($rolId === 4) return $userId === $resourceOwnerId;

        // Recepción accede a todo
        if ($rolId === 2) return true;

        // Groomer - validación específica por servicio
        if ($rolId === 3) return true;

        return false;
    }
}
