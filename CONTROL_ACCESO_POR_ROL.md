# Control de Acceso por Rol - Especificación

## 1. ARCHIVOS A MODIFICAR

```
Cambios requeridos:
├── src/Guards/RoleGuard.php (Y backend/src/Guards/RoleGuard.php)
│   └── Agregar métodos helper para validar permisos por rol
├── src/Utils/Helper.php (Y backend/src/Utils/Helper.php)  
│   └── Agregar función auxiliar para validar acceso por ruta
├── routes/api.php (Y backend/routes/api.php)
│   └── Agregar validaciones de rol a rutas específicas
└── config/app.php (Y backend/config/app.php)
    └── Definir matriz de permisos centralizados (opcional pero recomendado)
```

---

## 2. MATRIZ DE PERMISOS POR ROL

| Módulo | Admin (1) | Recepción (2) | Groomer (3) | Cliente (4) |
|--------|-----------|---------------|------------|-----------|
| **Gestión de Usuarios** | ✅ CRUD | ❌ | ❌ | ❌ |
| **Gestión de Roles** | ✅ CRUD | ❌ | ❌ | ❌ |
| **Agenda** | ✅ Ver | ✅ Ver/Crear | ✅ Solo propia | ❌ |
| **Clientes** | ✅ Ver | ✅ Ver/Crear | ❌ | ✅ Solo la propia |
| **Mascotas** | ✅ CRUD | ✅ Ver/Crear | ❌ | ✅ Solo propias |
| **Citas/Bookings** | ✅ CRUD | ✅ Ver/Crear/Confirmar | ✅ Ver asignadas | ✅ Solo propias |
| **Pagos** | ✅ CRUD | ✅ Ver/Registrar | ❌ | ✅ Ver propios |
| **Facturas** | ✅ CRUD | ✅ Ver/Generar | ❌ | ✅ Ver propias |
| **Reportes Financieros** | ✅ CRUD | ❌ | ❌ | ❌ |
| **Configuración Sistema** | ✅ CRUD | ❌ | ❌ | ❌ |

---

## 3. FUNCIÓN CENTRALIZADA DE VALIDACIÓN

### Dónde: `src/Guards/RoleGuard.php`

```php
/**
 * Matriz de permisos por rol y acción
 */
public static function hasPermission($rolId, $resource, $action) {
    $permissions = [
        1 => [ // ADMIN
            'usuarios' => ['create', 'read', 'update', 'delete', 'list'],
            'roles' => ['create', 'read', 'update', 'delete', 'list'],
            'agenda' => ['create', 'read', 'update', 'delete', 'list'],
            'clientes' => ['create', 'read', 'update', 'delete', 'list'],
            'mascotas' => ['create', 'read', 'update', 'delete', 'list'],
            'citas' => ['create', 'read', 'update', 'delete', 'list'],
            'pagos' => ['create', 'read', 'update', 'delete', 'list'],
            'facturas' => ['create', 'read', 'update', 'delete', 'list'],
            'reportes' => ['read', 'list'],
            'configuracion' => ['create', 'read', 'update', 'delete', 'list'],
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
            'agenda' => ['read', 'list'], // Solo ver agenda general
            'citas' => ['read', 'list'], // Ver citas asignadas
            'fichas' => ['read', 'create', 'update', 'list'], // Fichas de grooming
            'checklist' => ['create', 'update', 'read', 'list'],
            'fotos' => ['create', 'read', 'list'],
            'insumos' => ['read', 'list'], // Solo ver asignados
        ],
        4 => [ // CLIENTE
            'clientes' => ['read'], // Solo el suyo
            'mascotas' => ['read', 'create', 'list'], // Solo propias
            'citas' => ['read', 'create', 'list'], // Solo propias
            'pagos' => ['read', 'list'], // Solo propios
            'facturas' => ['read', 'list'], // Solo propias
            'notificaciones' => ['read', 'list'],
            'catalogo' => ['read', 'list'],
        ],
    ];
    
    return in_array($action, $permissions[$rolId][$resource] ?? []);
}

/**
 * Validar que solo admin puede acceder
 */
public static function mustBeAdmin() {
    return self::protect([1]);
}

/**
 * Validar que solo admin/recepción pueden acceder
 */
public static function mustBeAdminOrRecepcion() {
    return self::protect([1, 2]);
}

/**
 * Validar que solo admin/recepción/groomer pueden acceder
 */
public static function mustBeStaff() {
    return self::protect([1, 2, 3]);
}
```

---

## 4. PROTECCIONES A AGREGAR EN RUTAS

### Rutas de USUARIOS (Solo Admin) - LÍNEA 279+

```php
// POST /api/users/create-staff - Crear personal (ADMIN SOLO)
elseif ($method === 'POST' && $route === '/users/create-staff') {
    $user = AuthGuard::protect();
    RoleGuard::mustBeAdmin(); // ← YA EXISTE como RoleGuard::protect([1])
    // ... resto del código
}

// GET /api/users - Listar usuarios (ADMIN SOLO)
elseif ($method === 'GET' && $route === '/users') {
    $user = AuthGuard::protect();
    RoleGuard::mustBeAdmin(); // ← YA EXISTE como RoleGuard::protect([1])
    // ... resto del código
}

// PATCH /api/users/:id/status - Cambiar estado (ADMIN SOLO)
elseif ($method === 'PATCH' && preg_match('/^\/users\/(\d+)\/status$/', $route, $matches)) {
    $user = AuthGuard::protect();
    RoleGuard::mustBeAdmin(); // ← YA EXISTE como RoleGuard::protect([1])
    // ... resto del código
}
```

### Rutas de SESIONES - LÍNEA 331+

```php
// GET /api/sessions/me - Sesiones activas (TODOS LOS ROLES AUTENTICADOS)
elseif ($method === 'GET' && $route === '/sessions/me') {
    $user = AuthGuard::protect(); // ← Ya está protegido, es suficiente
    // ... resto del código
}
```

### Rutas de AUTENTICACIÓN - LÍNEA 199+

```php
// POST /api/auth/2fa/setup - Configurar 2FA (SOLO ADMIN actualmente)
elseif ($method === 'POST' && $route === '/auth/2fa/setup') {
    $user = AuthGuard::protect();
    RoleGuard::mustBeAdmin(); // ← YA EXISTE como RoleGuard::protect([1])
    // ... resto del código
}
```

---

## 5. CÓDIGOS EXACTOS A AGREGAR/MODIFICAR

### A. Actualizar `src/Guards/RoleGuard.php` (agregar después del método `protect()`)

```php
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
 * Valida permiso específico por rol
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
 * Valida acceso a recurso específico por rol e ID de usuario
 * Evita que clientes/groomers vean datos ajenos
 */
public static function canAccessResource($rolId, $userId, $resourceOwnerId, $resourceType = '') {
    // Admin puede acceder a todo
    if ($rolId === 1) return true;
    
    // Cliente solo accede a sus propios recursos
    if ($rolId === 4) return $userId === $resourceOwnerId;
    
    // Groomer solo accede a recursos asignados (se valida en servicio)
    if ($rolId === 3) return true; // La lógica detallada va en el servicio
    
    // Recepción accede a todo (validado en matriz de permisos)
    if ($rolId === 2) return true;
    
    return false;
}
```

### B. Reemplazar líneas 201 en `routes/api.php` (2FA Setup)

**Cambiar:**
```php
RoleGuard::protect([1]);
```

**Por:**
```php
RoleGuard::mustBeAdmin(); // Solo administrador puede usar 2FA
```

### C. Reemplazar líneas 281, 297, 313 en `routes/api.php` (User Management)

**Cambiar:**
```php
RoleGuard::protect([1]);
```

**Por:**
```php
RoleGuard::mustBeAdmin(); // Solo administrador puede gestionar usuarios
```

---

## 6. VALIDACIONES ADICIONALES EN SERVICIOS

### Dónde: `src/Services/UserService.php`

Agregar al inicio de cada método que accede a datos específicos del usuario:

```php
/**
 * Obtiene usuario por ID (respeta visibilidad por rol)
 */
public function getUserById($userId, $requestingUserId = null, $requestingRolId = null) {
    $user = new Usuario();
    $userData = $user->findById($userId);
    
    // Cliente solo puede ver su propio perfil
    if ($requestingRolId === 4 && $requestingUserId !== $userId) {
        throw new Exception('No tienes permiso para ver este perfil');
    }
    
    // Groomer solo puede ver perfiles de staff
    if ($requestingRolId === 3 && !in_array($userData['rol_id'], [1, 2, 3])) {
        throw new Exception('No tienes permiso para ver este perfil');
    }
    
    return $userData;
}
```

---

## 7. FRONTEND - VALIDACIONES ADICIONALES

### Archivo: `assets/js/app.js` y `frontend/public/assets/js/app.js`

Agregar verificaciones de rol antes de mostrar opciones:

```javascript
/**
 * Verifica si usuario puede acceder a recurso
 */
canAccessResource(resource) {
    const user = api.getUser();
    const rol = user?.rol_id;
    
    const permissions = {
        usuarios: [1], // Solo admin
        roles: [1],
        agenda: [1, 2, 3], // Admin, Recepción, Groomer
        clientes: [1, 2, 4], // Admin, Recepción, Cliente
        mascotas: [1, 2, 4],
        citas: [1, 2, 3, 4],
        pagos: [1, 2, 4],
        facturas: [1, 2, 4],
        reportes: [1], // Solo admin
    };
    
    return permissions[resource]?.includes(rol) ?? false;
}
```

---

## 8. RESUMEN DE CAMBIOS

| Archivo | Cambio | Línea |
|---------|--------|-------|
| `src/Guards/RoleGuard.php` | Agregar 5 métodos helper | Después de `protect()` |
| `backend/src/Guards/RoleGuard.php` | Agregar 5 métodos helper | Después de `protect()` |
| `routes/api.php` | Cambiar `RoleGuard::protect([1])` por `RoleGuard::mustBeAdmin()` | 201, 281, 297, 313 |
| `backend/routes/api.php` | Cambiar `RoleGuard::protect([1])` por `RoleGuard::mustBeAdmin()` | 184, 267, 283, 299 |

**Total de cambios:** 4 métodos nuevos en Guard + 8 líneas en rutas = ~50 líneas de código.

---

## 9. PRÓXIMOS PASOS (Para nuevas funcionalidades)

Para agregar validaciones de rol a nuevas rutas:

```php
// Patrón 1: Solo Admin
elseif ($method === 'GET' && $route === '/nueva-ruta') {
    $user = AuthGuard::protect();
    RoleGuard::mustBeAdmin(); // Solo administrador
    // ... lógica
}

// Patrón 2: Admin o Recepción
elseif ($method === 'POST' && $route === '/otra-ruta') {
    $user = AuthGuard::protect();
    RoleGuard::mustBeAdminOrRecepcion(); // Admin o Recepción
    // ... lógica
}

// Patrón 3: Staff (Admin, Recepción o Groomer)
elseif ($method === 'GET' && $route === '/staff-ruta') {
    $user = AuthGuard::protect();
    RoleGuard::mustBeStaff(); // Cualquier staff
    // ... lógica
}

// Patrón 4: Validación de acceso a recurso específico
elseif ($method === 'GET' && preg_match('/^\/clientes\/(\d+)$/', $route, $m)) {
    $user = AuthGuard::protect();
    $clienteId = $m[1];
    
    // Cliente solo ve su propio perfil
    if ($user['rol_id'] === 4 && $user['usuario_id'] !== $clienteId) {
        Response::forbidden('No tienes permiso para ver este cliente');
    }
    // ... lógica
}
```
