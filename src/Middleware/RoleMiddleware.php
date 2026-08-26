<?php
/**
 * Middleware de Roles
 */

class RoleMiddleware {
    /**
     * Verifica si el usuario tiene el rol permitido
     */
    public static function checkRole($allowedRoles) {
        $user = AuthMiddleware::getAuthenticatedUser();
        
        $config = require __DIR__ . '/../../config/app.php';
        $roleId = (int)$user['rol_id'];
        
        // Convertir nombres de roles a IDs si es necesario
        $allowedRoleIds = [];
        foreach ($allowedRoles as $role) {
            if (is_string($role)) {
                $allowedRoleIds[] = (int)($config['roles'][$role] ?? $role);
            } else {
                $allowedRoleIds[] = (int)$role;
            }
        }
        
        if (!in_array($roleId, $allowedRoleIds)) {
            Response::forbidden('No tienes permiso para acceder a este recurso');
        }
        
        return $user;
    }
}
