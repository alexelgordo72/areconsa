const bcrypt = require('bcrypt');
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const app = express();
const PORT = 8083;

// Configuración de la base de datos
const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'areconsa_user',
    password: 'Gonda0216*',
    database: 'areconsadb'
});

app.use(cors({ origin: '*' }));
app.use(express.json());

// ==================== MIDDLEWARE DE AUTENTICACIÓN ====================
const authMiddleware = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Token requerido' });
    }
    try {
        const decoded = jwt.verify(token, 'areconsa_super_secret_key_2025_Gonda0216');
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Token inválido' });
    }
};

// ==================== AUTENTICACIÓN ====================
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const result = await pool.query(
            'SELECT id, email, password_hash, perfil, nombres, apellidos FROM usuarios WHERE email = $1 AND activo = true',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const user = result.rows[0];

        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, perfil: user.perfil },
            'areconsa_super_secret_key_2025_Gonda0216',
            { expiresIn: '8h' }
        );

        res.json({ token, perfil: user.perfil, usuario: user });
    } catch (err) {
        console.error('Error en login:', err);
        res.status(500).json({ error: 'Error interno' });
    }
});

// ==================== EQUIPOS ====================
app.get('/api/equipos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM equipos ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== CENTROS DE COSTO ====================
app.get('/api/centros-costo', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM centros_costo WHERE activo = true ORDER BY codigo');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== CLIENTES ====================
app.get('/api/clientes', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM clientes ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== MANTENIMIENTOS ====================
app.get('/api/mantenimientos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM mantenimientos ORDER BY id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== DOCUMENTOS DE EQUIPOS ====================
app.get('/api/documentos/equipo/:id', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM documentos_equipo WHERE equipo_id = $1 ORDER BY id',
            [req.params.id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/documentos/equipo/:id', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const { tipo_documento, numero_documento, fecha_expedicion, fecha_vencimiento } = req.body;
        const result = await queryWithIsoAudit(
            req,
            `UPDATE documentos_equipo
             SET tipo_documento = $1,
                 numero_documento = $2,
                 fecha_expedicion = $3,
                 fecha_vencimiento = $4
             WHERE id = $5 RETURNING *`,
            [tipo_documento, numero_documento || null, fecha_expedicion || null, fecha_vencimiento, id],
            req.body?.motivo_cambio || req.headers['x-change-reason'] || 'Actualización documento equipo'
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Documento de equipo no encontrado' });
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error actualizando documento de equipo:', error);
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/documentos/empleado/:id', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const { tipo_documento, numero_documento, fecha_expedicion, fecha_vencimiento } = req.body;
        const result = await queryWithIsoAudit(
            req,
            `UPDATE documentos_empleado
             SET tipo_documento = $1,
                 numero_documento = $2,
                 fecha_expedicion = $3,
                 fecha_vencimiento = $4
             WHERE id = $5 RETURNING *`,
            [tipo_documento, numero_documento || null, fecha_expedicion || null, fecha_vencimiento, id],
            req.body?.motivo_cambio || req.headers['x-change-reason'] || 'Actualización documento empleado'
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Documento de empleado no encontrado' });
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error actualizando documento de empleado:', error);
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/documentos/equipo/:id', authMiddleware, async (req, res) => {
    try {
        const result = await queryWithIsoAudit(
            req,
            'DELETE FROM documentos_equipo WHERE id = $1 RETURNING *',
            [req.params.id],
            req.body?.motivo_cambio || req.headers['x-change-reason'] || 'Eliminación documento equipo'
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Documento no encontrado' });
        }
        res.json({ message: 'Documento eliminado', id: req.params.id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== EMPLEADOS ====================
app.get('/api/empleados', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM empleados ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== DOCUMENTOS DE EMPLEADOS ====================
app.get('/api/empleados/:id/documentos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM documentos_empleado WHERE empleado_id = $1 ORDER BY id',
            [req.params.id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== DOCUMENTOS ISO ====================
app.get('/api/documentos-iso', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM documentos_iso ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== COMBUSTIBLE ====================
app.use('/api/combustible', require('./routes/combustible'));

app.get('/api/combustible/tipos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM tipos_combustible ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/combustible/resumen', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT c.equipo_id, e.tipo as equipo_tipo,
                   SUM(c.galones) as total_galones,
                   SUM(c.galones * c.valor_galon) as total_gastado
            FROM combustible_registros c
            JOIN equipos e ON c.equipo_id = e.id
            GROUP BY c.equipo_id, e.tipo
        `);
        res.json(result.rows);
    } catch (err) {
        res.json([]);
    }
});

// ==================== ORDENES DE TRABAJO ====================
app.get('/api/ordenes-trabajo', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM ordenes_trabajo ORDER BY id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== COTIZACIONES ====================
app.get('/api/cotizaciones', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM cotizaciones ORDER BY id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== INVENTARIO REPUESTOS ====================
app.get('/api/inventario/repuestos', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM repuestos ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== INVENTARIO STOCK ====================
app.get('/api/inventario/stock', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                r.id,
                r.codigo,
                r.nombre,
                r.descripcion,
                c.nombre as categoria,
                r.stock_actual,
                r.stock_minimo,
                r.unidad_medida,
                r.ubicacion
            FROM repuestos r
            LEFT JOIN categorias_repuestos c ON r.categoria_id = c.id
            ORDER BY r.nombre
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== INVENTARIO CATEGORIAS ====================
app.get('/api/inventario/categorias', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                id,
                nombre,
                descripcion
            FROM categorias_repuestos
            ORDER BY nombre
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== USUARIOS ====================
app.get('/api/usuarios', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT id, email, perfil, nombres, apellidos, activo FROM usuarios ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== PROVEEDORES ====================
app.get('/api/proveedores', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM proveedores ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== ALERTAS ====================
// ==================== ALERTAS ====================
// [DESACTIVADO - ahora en routes/alertas.js] app.get('/api/alertas/vencimientos', authMiddleware, async (req, res) => {
// [DESACTIVADO - ahora en routes/alertas.js]     try {
// [DESACTIVADO - ahora en routes/alertas.js]         const equiposResult = await pool.query(`
// [DESACTIVADO - ahora en routes/alertas.js]             SELECT 
// [DESACTIVADO - ahora en routes/alertas.js]                 'EQUIPO' as entidad_tipo,
// [DESACTIVADO - ahora en routes/alertas.js]                 e.id as entidad_id,
// [DESACTIVADO - ahora en routes/alertas.js]                 e.tipo || ' (' || e.placa || ')' as entidad_nombre,
// [DESACTIVADO - ahora en routes/alertas.js]                 de.tipo_documento as documento,
// [DESACTIVADO - ahora en routes/alertas.js]                 de.numero_documento as numero,
// [DESACTIVADO - ahora en routes/alertas.js]                 de.fecha_expedicion,
// [DESACTIVADO - ahora en routes/alertas.js]                 de.fecha_vencimiento,
// [DESACTIVADO - ahora en routes/alertas.js]                 (de.fecha_vencimiento - CURRENT_DATE) as dias_aviso,
// [DESACTIVADO - ahora en routes/alertas.js]                 de.id as documento_id
// [DESACTIVADO - ahora en routes/alertas.js]             FROM documentos_equipo de
// [DESACTIVADO - ahora en routes/alertas.js]             JOIN equipos e ON de.equipo_id = e.id
// [DESACTIVADO - ahora en routes/alertas.js]             WHERE de.fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
// [DESACTIVADO - ahora en routes/alertas.js]               AND de.fecha_vencimiento >= CURRENT_DATE
// [DESACTIVADO - ahora en routes/alertas.js]             ORDER BY de.fecha_vencimiento ASC
// [DESACTIVADO - ahora en routes/alertas.js]         `);

// [DESACTIVADO - ahora en routes/alertas.js]         const empleadosResult = await pool.query(`
// [DESACTIVADO - ahora en routes/alertas.js]             SELECT 
// [DESACTIVADO - ahora en routes/alertas.js]                 'EMPLEADO' as entidad_tipo,
// [DESACTIVADO - ahora en routes/alertas.js]                 emp.id as entidad_id,
// [DESACTIVADO - ahora en routes/alertas.js]                 emp.nombres || ' ' || emp.apellidos as entidad_nombre,
// [DESACTIVADO - ahora en routes/alertas.js]                 de.tipo_documento as documento,
// [DESACTIVADO - ahora en routes/alertas.js]                 de.numero_documento as numero,
// [DESACTIVADO - ahora en routes/alertas.js]                 de.fecha_expedicion,
// [DESACTIVADO - ahora en routes/alertas.js]                 de.fecha_vencimiento,
// [DESACTIVADO - ahora en routes/alertas.js]                 (de.fecha_vencimiento - CURRENT_DATE) as dias_aviso,
// [DESACTIVADO - ahora en routes/alertas.js]                 de.id as documento_id
// [DESACTIVADO - ahora en routes/alertas.js]             FROM documentos_empleado de
// [DESACTIVADO - ahora en routes/alertas.js]             JOIN empleados emp ON de.empleado_id = emp.id
// [DESACTIVADO - ahora en routes/alertas.js]             WHERE de.fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
// [DESACTIVADO - ahora en routes/alertas.js]               AND de.fecha_vencimiento >= CURRENT_DATE
// [DESACTIVADO - ahora en routes/alertas.js]             ORDER BY de.fecha_vencimiento ASC
// [DESACTIVADO - ahora en routes/alertas.js]         `);

// [DESACTIVADO - ahora en routes/alertas.js]         const alertas = [...equiposResult.rows, ...empleadosResult.rows];
// [DESACTIVADO - ahora en routes/alertas.js]         res.json(alertas);
// [DESACTIVADO - ahora en routes/alertas.js]     } catch (error) {
// [DESACTIVADO - ahora en routes/alertas.js]         console.error('Error en alertas:', error);
// [DESACTIVADO - ahora en routes/alertas.js]         res.status(500).json({ error: error.message });
// [DESACTIVADO - ahora en routes/alertas.js]     }
// [DESACTIVADO - ahora en routes/alertas.js] });

// [DESACTIVADO - ahora en routes/alertas.js] app.get('/api/alertas/resumen', authMiddleware, async (req, res) => {
// [DESACTIVADO - ahora en routes/alertas.js]     try {
// [DESACTIVADO - ahora en routes/alertas.js]         const result = await pool.query(`
// [DESACTIVADO - ahora en routes/alertas.js]             SELECT 
// [DESACTIVADO - ahora en routes/alertas.js]                 COUNT(*) as total,
// [DESACTIVADO - ahora en routes/alertas.js]                 COUNT(CASE WHEN dias_aviso <= 7 THEN 1 END) as urgentes,
// [DESACTIVADO - ahora en routes/alertas.js]                 COUNT(CASE WHEN dias_aviso > 7 AND dias_aviso <= 15 THEN 1 END) as proximas
// [DESACTIVADO - ahora en routes/alertas.js]             FROM (
// [DESACTIVADO - ahora en routes/alertas.js]                 SELECT (fecha_vencimiento - CURRENT_DATE) as dias_aviso
// [DESACTIVADO - ahora en routes/alertas.js]                 FROM documentos_equipo
// [DESACTIVADO - ahora en routes/alertas.js]                 WHERE fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
// [DESACTIVADO - ahora en routes/alertas.js]                   AND fecha_vencimiento >= CURRENT_DATE
// [DESACTIVADO - ahora en routes/alertas.js]                 UNION ALL
// [DESACTIVADO - ahora en routes/alertas.js]                 SELECT (fecha_vencimiento - CURRENT_DATE) as dias_aviso
// [DESACTIVADO - ahora en routes/alertas.js]                 FROM documentos_empleado
// [DESACTIVADO - ahora en routes/alertas.js]                 WHERE fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
// [DESACTIVADO - ahora en routes/alertas.js]                   AND fecha_vencimiento >= CURRENT_DATE
// [DESACTIVADO - ahora en routes/alertas.js]             ) as todas
// [DESACTIVADO - ahora en routes/alertas.js]         `);
// [DESACTIVADO - ahora en routes/alertas.js]         res.json(result.rows[0] || { total: 0, urgentes: 0, proximas: 0 });
// [DESACTIVADO - ahora en routes/alertas.js]     } catch (error) {
// [DESACTIVADO - ahora en routes/alertas.js]         res.status(500).json({ error: error.message });
// [DESACTIVADO - ahora en routes/alertas.js]     }
// [DESACTIVADO - ahora en routes/alertas.js] });


// ==================== HEALTH CHECK ====================
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Servidor funcionando' });
});


const alertasRoutes = require('./routes/alertas');
app.use('/api/alertas', alertasRoutes);


const extintoresRoutes = require('./routes/extintores');
app.use('/api/extintores', extintoresRoutes);

app.use("/api/sig", require("./routes/sig"));


// ==================== GESTIÓN HUMANA ====================
app.use('/api/gestion-humana', require('./routes/gestionHumana'));


// ==================== PERMISOS DE ACCESO ====================
app.use('/api/permisos-app', require('./routes/permisosApp'));
app.use('/api/iso', require('./routes/iso'));
app.use('/api/analytics', require('./routes/analytics'));


// ==================== CRON ALERTAS LUNES ====================
require('./alertas_lunes');

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
});
