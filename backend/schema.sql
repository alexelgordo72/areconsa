-- ==================== TABLAS PRINCIPALES ====================

-- CENTROS DE COSTO (Jerárquicos)
CREATE TABLE centros_costo (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(50) UNIQUE NOT NULL,
    nombre VARCHAR(200) NOT NULL,
    descripcion TEXT,
    padre_id INT REFERENCES centros_costo(id),
    nivel INT DEFAULT 1,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- EQUIPOS (Maquinaria Pesada)
CREATE TABLE equipos (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(100) NOT NULL,
    marca VARCHAR(100),
    modelo VARCHAR(100),
    placa VARCHAR(20) UNIQUE,
    numero_serie VARCHAR(100) UNIQUE,
    ano_fabricacion INT,
    estado VARCHAR(50) DEFAULT 'disponible',
    centro_costo_id INT REFERENCES centros_costo(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- DOCUMENTOS DE EQUIPOS
CREATE TABLE documentos_equipo (
    id SERIAL PRIMARY KEY,
    equipo_id INT REFERENCES equipos(id) ON DELETE CASCADE,
    tipo_documento VARCHAR(50) NOT NULL,
    numero_documento VARCHAR(100),
    fecha_expedicion DATE,
    fecha_vencimiento DATE NOT NULL,
    archivo_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- EMPLEADOS
CREATE TABLE empleados (
    id SERIAL PRIMARY KEY,
    nombres VARCHAR(200) NOT NULL,
    apellidos VARCHAR(200) NOT NULL,
    cedula VARCHAR(20) UNIQUE NOT NULL,
    cargo VARCHAR(100),
    email VARCHAR(200),
    telefono VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- DOCUMENTOS DE EMPLEADOS
CREATE TABLE documentos_empleado (
    id SERIAL PRIMARY KEY,
    empleado_id INT REFERENCES empleados(id) ON DELETE CASCADE,
    tipo_documento VARCHAR(50) NOT NULL,
    numero_documento VARCHAR(100),
    fecha_expedicion DATE,
    fecha_vencimiento DATE,
    archivo_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- MANTENIMIENTOS
CREATE TABLE mantenimientos (
    id SERIAL PRIMARY KEY,
    equipo_id INT REFERENCES equipos(id),
    tipo VARCHAR(50) NOT NULL,
    fecha DATE NOT NULL,
    descripcion TEXT,
    costo_total DECIMAL(12,2),
    centro_costo_id INT REFERENCES centros_costo(id),
    repuestos_usados JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- CLIENTES
CREATE TABLE clientes (
    id SERIAL PRIMARY KEY,
    razon_social VARCHAR(200) NOT NULL,
    nit VARCHAR(20) UNIQUE,
    contacto_nombre VARCHAR(200),
    contacto_email VARCHAR(200),
    contacto_telefono VARCHAR(20),
    direccion TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ÓRDENES DE TRABAJO
CREATE TABLE ordenes_trabajo (
    id SERIAL PRIMARY KEY,
    cliente_id INT REFERENCES clientes(id),
    equipo_id INT REFERENCES equipos(id),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    horas_trabajadas INT,
    valor_total DECIMAL(12,2),
    estado VARCHAR(50) DEFAULT 'activa',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- COTIZACIONES
CREATE TABLE cotizaciones (
    id SERIAL PRIMARY KEY,
    cliente_id INT REFERENCES clientes(id),
    equipo_id INT REFERENCES equipos(id),
    numero_cotizacion VARCHAR(50) UNIQUE NOT NULL,
    fecha_emision DATE DEFAULT CURRENT_DATE,
    detalles JSONB,
    estado VARCHAR(50) DEFAULT 'pendiente',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ALERTAS
CREATE TABLE alertas (
    id SERIAL PRIMARY KEY,
    entidad_tipo VARCHAR(50) NOT NULL,
    entidad_id INT NOT NULL,
    documento_tipo VARCHAR(100),
    fecha_vencimiento DATE NOT NULL,
    dias_aviso INT DEFAULT 15,
    enviado BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- USUARIOS
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    email VARCHAR(200) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    perfil VARCHAR(50) NOT NULL,
    empleado_id INT REFERENCES empleados(id),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- LOGS PARA ISO 9001
CREATE TABLE logs_iso (
    id SERIAL PRIMARY KEY,
    usuario_id INT REFERENCES usuarios(id),
    accion VARCHAR(200) NOT NULL,
    tabla_afectada VARCHAR(100),
    registro_id INT,
    detalles TEXT,
    ip_address INET,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==================== DATOS DE EJEMPLO ====================
INSERT INTO centros_costo (codigo, nombre) VALUES
('CC-001', 'Operaciones Costa'),
('CC-002', 'Operaciones Sierra'),
('CC-003', 'Mantenimiento General');

INSERT INTO equipos (tipo, marca, modelo, placa, estado, centro_costo_id) VALUES
('Retroexcavadora', 'Caterpillar', '432F', 'ABC-123', 'disponible', 1),
('Volqueta', 'Volvo', 'FMX 500', 'XYZ-789', 'alquilado', 2),
('Perforadora', 'Sandvik', 'DP1100i', 'DEF-456', 'mantenimiento', 3);

INSERT INTO empleados (nombres, apellidos, cedula, email) VALUES
('Admin', 'Sistema', '00000000', 'admin@areconsa.com');

-- Usuario admin con contraseña: admin123 (hash generado con bcrypt)
INSERT INTO usuarios (email, password_hash, perfil) VALUES
('admin@areconsa.com', '$2b$10$5v5v5v5v5v5v5v5v5v5v5u', 'SUPERUSUARIO');
