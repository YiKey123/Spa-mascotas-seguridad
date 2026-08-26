-- ============================================================
-- Pet Spa - Base de Datos SQL
-- Nombre: spa_mascotas_db
-- ============================================================

-- TABLA DE ROLES
CREATE TABLE IF NOT EXISTS roles (
  id_rol INT PRIMARY KEY AUTO_INCREMENT,
  nombre VARCHAR(50) NOT NULL UNIQUE,
  descripcion TEXT,
  CONSTRAINT roles_uk UNIQUE (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO roles (id_rol, nombre, descripcion) VALUES 
(1, 'administrador', 'Administrador del sistema'),
(2, 'recepcion', 'Personal de recepción'),
(3, 'groomer', 'Especialista en grooming'),
(4, 'cliente', 'Cliente del Pet Spa')
ON DUPLICATE KEY UPDATE nombre=VALUES(nombre);

-- TABLA USUARIOS (MODIFICADA)
CREATE TABLE IF NOT EXISTS usuarios (
  id_usuario INT PRIMARY KEY AUTO_INCREMENT,
  rol_id INT NOT NULL,
  nombre_completo VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  telefono VARCHAR(20),
  ci VARCHAR(50) UNIQUE,
  direccion_fisica TEXT,
  password_hash VARCHAR(255) NOT NULL,
  two_factor_secret VARCHAR(255),
  two_factor_enabled BOOLEAN DEFAULT 0,
  esta_verificado BOOLEAN DEFAULT 0,
  activo BOOLEAN DEFAULT 1,
  intentos_fallidos INT DEFAULT 0,
  bloqueado_hasta DATETIME,
  ultimo_acceso DATETIME,
  fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rol_id) REFERENCES roles(id_rol),
  INDEX idx_email (email),
  INDEX idx_rol_id (rol_id),
  INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA USUARIOS TEMPORALES
CREATE TABLE IF NOT EXISTS usuarios_temporales (
  id_temp INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  token_validacion VARCHAR(255) NOT NULL UNIQUE,
  fecha_expiracion DATETIME NOT NULL,
  datos_json JSON,
  fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_token (token_validacion),
  INDEX idx_expiracion (fecha_expiracion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA SESIONES DE USUARIO
CREATE TABLE IF NOT EXISTS user_sessions (
  id_sesion INT PRIMARY KEY AUTO_INCREMENT,
  usuario_id INT NOT NULL,
  token_jwt TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  fecha_expiracion DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id_usuario),
  INDEX idx_usuario_id (usuario_id),
  INDEX idx_expiracion (fecha_expiracion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA AUDIT LOG
CREATE TABLE IF NOT EXISTS audit_log (
  id_audit INT PRIMARY KEY AUTO_INCREMENT,
  usuario_id INT,
  rol_nombre VARCHAR(50),
  accion VARCHAR(100) NOT NULL,
  tabla_afectada VARCHAR(100),
  registro_id INT,
  descripcion TEXT,
  ip_address VARCHAR(45),
  user_agent TEXT,
  fecha_evento DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id_usuario),
  INDEX idx_usuario_id (usuario_id),
  INDEX idx_accion (accion),
  INDEX idx_fecha (fecha_evento)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA CLIENTES
CREATE TABLE IF NOT EXISTS clientes (
  id_cliente INT PRIMARY KEY AUTO_INCREMENT,
  usuario_id INT NOT NULL UNIQUE,
  preferencias_notificacion VARCHAR(255) DEFAULT 'email,sms',
  horarios_preferidos VARCHAR(255) DEFAULT 'mañana,tarde',
  fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id_usuario),
  INDEX idx_usuario_id (usuario_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA GROOMERS
CREATE TABLE IF NOT EXISTS groomers (
  id_groomer INT PRIMARY KEY AUTO_INCREMENT,
  usuario_id INT NOT NULL UNIQUE,
  especialidad VARCHAR(100) DEFAULT 'General',
  turno VARCHAR(50) DEFAULT 'matutino',
  capacidad_simultanea INT DEFAULT 3,
  horario_trabajo VARCHAR(100) DEFAULT '08:00-17:00',
  rating_promedio DECIMAL(3,1) DEFAULT 0.0,
  activo BOOLEAN DEFAULT 1,
  fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id_usuario),
  INDEX idx_usuario_id (usuario_id),
  INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLAS ADICIONALES YA EXISTENTES EN EL SISTEMA
-- Estas tablas deben existir en tu BD para que el sistema funcione
-- ============================================================

-- TABLA MASCOTAS (EXISTENTE)
CREATE TABLE IF NOT EXISTS mascotas (
  id_mascota INT PRIMARY KEY AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  especie VARCHAR(50),
  raza VARCHAR(100),
  peso DECIMAL(6,2),
  fecha_nacimiento DATE,
  foto VARCHAR(255),
  historial_medico TEXT,
  alergias TEXT,
  observaciones TEXT,
  fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA MASCOTA_DUEÑO (EXISTENTE)
CREATE TABLE IF NOT EXISTS mascota_dueno (
  id_relacion INT PRIMARY KEY AUTO_INCREMENT,
  id_mascota INT NOT NULL,
  id_cliente INT NOT NULL,
  fecha_desde DATE,
  fecha_hasta DATE,
  es_principal BOOLEAN DEFAULT 1,
  FOREIGN KEY (id_mascota) REFERENCES mascotas(id_mascota),
  FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA VACUNAS_MASCOTA (EXISTENTE)
CREATE TABLE IF NOT EXISTS vacunas_mascota (
  id_vacuna INT PRIMARY KEY AUTO_INCREMENT,
  id_mascota INT NOT NULL,
  tipo_vacuna VARCHAR(100),
  fecha_administracion DATE,
  fecha_proxima_dosis DATE,
  veterinario VARCHAR(100),
  observaciones TEXT,
  FOREIGN KEY (id_mascota) REFERENCES mascotas(id_mascota)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA HISTORIAL_MASCOTA (EXISTENTE)
CREATE TABLE IF NOT EXISTS historial_mascota (
  id_historial INT PRIMARY KEY AUTO_INCREMENT,
  id_mascota INT NOT NULL,
  tipo_evento VARCHAR(50),
  descripcion TEXT,
  fecha_evento DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_mascota) REFERENCES mascotas(id_mascota)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA SERVICIOS (EXISTENTE)
CREATE TABLE IF NOT EXISTS servicios (
  id_servicio INT PRIMARY KEY AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT,
  precio DECIMAL(10,2),
  duracion_minutos INT,
  activo BOOLEAN DEFAULT 1,
  fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA DISPONIBILIDAD_GROOMER (EXISTENTE)
CREATE TABLE IF NOT EXISTS disponibilidad_groomer (
  id_disponibilidad INT PRIMARY KEY AUTO_INCREMENT,
  id_groomer INT NOT NULL,
  dia_semana INT,
  hora_inicio TIME,
  hora_fin TIME,
  capacidad INT,
  capacidad_maxima INT DEFAULT 8,
  FOREIGN KEY (id_groomer) REFERENCES groomers(id_groomer)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA BLOQUEOS_AGENDA (EXISTENTE)
CREATE TABLE IF NOT EXISTS bloqueos_agenda (
  id_bloqueo INT PRIMARY KEY AUTO_INCREMENT,
  id_groomer INT,
  fecha_bloqueo DATE,
  hora_inicio TIME,
  hora_fin TIME,
  motivo VARCHAR(255),
  FOREIGN KEY (id_groomer) REFERENCES groomers(id_groomer)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA CITAS (EXISTENTE)
CREATE TABLE IF NOT EXISTS citas (
  id_cita INT PRIMARY KEY AUTO_INCREMENT,
  id_cliente INT NOT NULL,
  id_mascota INT NOT NULL,
  id_groomer INT,
  id_servicio INT,
  fecha_cita DATETIME,
  estado VARCHAR(50),
  notas TEXT,
  fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente),
  FOREIGN KEY (id_mascota) REFERENCES mascotas(id_mascota),
  FOREIGN KEY (id_groomer) REFERENCES groomers(id_groomer),
  FOREIGN KEY (id_servicio) REFERENCES servicios(id_servicio)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA FICHAS_GROOMING (EXISTENTE)
CREATE TABLE IF NOT EXISTS fichas_grooming (
  id_ficha INT PRIMARY KEY AUTO_INCREMENT,
  id_cita INT NOT NULL,
  fecha_creacion DATETIME,
  estado_inicial TEXT,
  estado_final TEXT,
  observaciones TEXT,
  tiempo_total_minutos INT,
  FOREIGN KEY (id_cita) REFERENCES citas(id_cita)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA CHECKLIST_ITEMS (EXISTENTE)
CREATE TABLE IF NOT EXISTS checklist_items (
  id_item INT PRIMARY KEY AUTO_INCREMENT,
  nombre VARCHAR(100),
  descripcion TEXT,
  activo BOOLEAN DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA SERVICIO_CHECKLIST_TEMPLATE (EXISTENTE)
CREATE TABLE IF NOT EXISTS servicio_checklist_template (
  id_relacion INT PRIMARY KEY AUTO_INCREMENT,
  id_servicio INT NOT NULL,
  id_item INT NOT NULL,
  orden INT,
  obligatorio BOOLEAN DEFAULT 0,
  FOREIGN KEY (id_servicio) REFERENCES servicios(id_servicio),
  FOREIGN KEY (id_item) REFERENCES checklist_items(id_item)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA CHECKLIST_SERVICIO (EXISTENTE)
CREATE TABLE IF NOT EXISTS checklist_servicio (
  id_checklist INT PRIMARY KEY AUTO_INCREMENT,
  id_ficha INT NOT NULL,
  id_item INT NOT NULL,
  completado BOOLEAN DEFAULT 0,
  nota TEXT,
  fecha_completacion DATETIME,
  FOREIGN KEY (id_ficha) REFERENCES fichas_grooming(id_ficha),
  FOREIGN KEY (id_item) REFERENCES checklist_items(id_item)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA FOTOS_FICHA (EXISTENTE)
CREATE TABLE IF NOT EXISTS fotos_ficha (
  id_foto INT PRIMARY KEY AUTO_INCREMENT,
  id_ficha INT NOT NULL,
  ruta_foto VARCHAR(255),
  tipo_foto VARCHAR(50),
  fecha_captura DATETIME,
  FOREIGN KEY (id_ficha) REFERENCES fichas_grooming(id_ficha)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLAS DE PRODUCTOS Y INVENTARIO
CREATE TABLE IF NOT EXISTS categorias_producto (
  id_categoria INT PRIMARY KEY AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT,
  activo BOOLEAN DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS productos (
  id_producto INT PRIMARY KEY AUTO_INCREMENT,
  id_categoria INT NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT,
  precio DECIMAL(10,2),
  stock INT DEFAULT 0,
  activo BOOLEAN DEFAULT 1,
  fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_categoria) REFERENCES categorias_producto(id_categoria)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS producto_variantes (
  id_variante INT PRIMARY KEY AUTO_INCREMENT,
  id_producto INT NOT NULL,
  nombre VARCHAR(100),
  sku VARCHAR(50),
  precio DECIMAL(10,2),
  stock INT,
  FOREIGN KEY (id_producto) REFERENCES productos(id_producto)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLAS DE PEDIDOS Y VENTAS
CREATE TABLE IF NOT EXISTS carritos (
  id_carrito INT PRIMARY KEY AUTO_INCREMENT,
  id_cliente INT NOT NULL,
  total DECIMAL(10,2) DEFAULT 0,
  fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion DATETIME ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS detalle_carrito (
  id_detalle INT PRIMARY KEY AUTO_INCREMENT,
  id_carrito INT NOT NULL,
  id_producto INT,
  id_variante INT,
  cantidad INT,
  precio_unitario DECIMAL(10,2),
  subtotal DECIMAL(10,2),
  FOREIGN KEY (id_carrito) REFERENCES carritos(id_carrito),
  FOREIGN KEY (id_producto) REFERENCES productos(id_producto)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pedidos (
  id_pedido INT PRIMARY KEY AUTO_INCREMENT,
  id_cliente INT NOT NULL,
  numero_pedido VARCHAR(50) UNIQUE,
  total DECIMAL(10,2),
  estado VARCHAR(50),
  fecha_pedido DATETIME DEFAULT CURRENT_TIMESTAMP,
  fecha_entrega DATETIME,
  FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS detalle_pedido (
  id_detalle INT PRIMARY KEY AUTO_INCREMENT,
  id_pedido INT NOT NULL,
  id_producto INT,
  cantidad INT,
  precio_unitario DECIMAL(10,2),
  subtotal DECIMAL(10,2),
  FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido),
  FOREIGN KEY (id_producto) REFERENCES productos(id_producto)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ventas (
  id_venta INT PRIMARY KEY AUTO_INCREMENT,
  id_pedido INT,
  monto DECIMAL(10,2),
  metodo_pago VARCHAR(50),
  estado VARCHAR(50),
  fecha_venta DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS facturas (
  id_factura INT PRIMARY KEY AUTO_INCREMENT,
  id_venta INT,
  numero_factura VARCHAR(50) UNIQUE,
  fecha_factura DATETIME,
  total DECIMAL(10,2),
  FOREIGN KEY (id_venta) REFERENCES ventas(id_venta)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS detalle_factura (
  id_detalle INT PRIMARY KEY AUTO_INCREMENT,
  id_factura INT,
  descripcion TEXT,
  cantidad INT,
  precio_unitario DECIMAL(10,2),
  subtotal DECIMAL(10,2),
  FOREIGN KEY (id_factura) REFERENCES facturas(id_factura)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pagos (
  id_pago INT PRIMARY KEY AUTO_INCREMENT,
  id_venta INT,
  monto DECIMAL(10,2),
  metodo_pago VARCHAR(50),
  estado VARCHAR(50),
  referencia VARCHAR(100),
  fecha_pago DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_venta) REFERENCES ventas(id_venta)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLAS DE NOTIFICACIONES
CREATE TABLE IF NOT EXISTS notificaciones (
  id_notificacion INT PRIMARY KEY AUTO_INCREMENT,
  usuario_id INT,
  tipo VARCHAR(50),
  titulo VARCHAR(255),
  mensaje TEXT,
  enlace VARCHAR(255),
  leido BOOLEAN DEFAULT 0,
  fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id_usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS log_notificaciones (
  id_log INT PRIMARY KEY AUTO_INCREMENT,
  id_notificacion INT,
  canal VARCHAR(50),
  estado VARCHAR(50),
  fecha_envio DATETIME,
  FOREIGN KEY (id_notificacion) REFERENCES notificaciones(id_notificacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- TABLA DE ENCUESTAS
CREATE TABLE IF NOT EXISTS encuestas_servicio (
  id_encuesta INT PRIMARY KEY AUTO_INCREMENT,
  id_cliente INT,
  id_cita INT,
  calificacion_general INT,
  calificacion_groomer INT,
  calificacion_servicio INT,
  comentarios TEXT,
  fecha_encuesta DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente),
  FOREIGN KEY (id_cita) REFERENCES citas(id_cita)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- DATOS INICIALES DE PRUEBA (OPCIONAL)
-- Descomenta si deseas datos de prueba
-- ============================================================

-- INSERT INTO usuarios (rol_id, nombre_completo, email, password_hash, esta_verificado, activo)
-- VALUES 
-- (1, 'Administrador', 'admin@petspa.com', '$2y$10$...', 1, 1),
-- (4, 'Cliente Test', 'cliente@petspa.com', '$2y$10$...', 1, 1);

-- ============================================================
-- FIN DEL SCRIPT SQL
-- ============================================================
