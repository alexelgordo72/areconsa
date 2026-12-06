const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');
const { enviarSMS } = require('../utils/smsService');
const { ejecutarAlertasSMS } = require('../utils/verificarAlertasSMS');

router.use(authMiddleware);

const SQL_ALERTAS_ACTIVAS = `
  SELECT
    ('EQUIPO_' || de.id || '_' || TO_CHAR(de.fecha_vencimiento, 'YYYYMMDD')) AS alerta_key,
    'EQUIPO'::text AS categoria,
    de.tipo_documento::text AS titulo_doc,
    CONCAT(e.tipo, ' ', e.placa)::text AS entidad,
    TO_CHAR(de.fecha_vencimiento, 'YYYY-MM-DD')::text AS fecha_vencimiento,
    (de.fecha_vencimiento - CURRENT_DATE)::int AS dias_restantes,
    NULL::int AS stock_actual,
    NULL::int AS stock_minimo,
    NULL::text AS unidad_medida,
    'dashboard.html'::text AS destino_url
  FROM documentos_equipo de
  JOIN equipos e ON de.equipo_id = e.id
  WHERE de.fecha_vencimiento <= CURRENT_DATE + 30

  UNION ALL

  SELECT
    ('EMPLEADO_' || de.id || '_' || TO_CHAR(de.fecha_vencimiento, 'YYYYMMDD')) AS alerta_key,
    'EMPLEADO'::text AS categoria,
    de.tipo_documento::text AS titulo_doc,
    CONCAT(emp.nombres, ' ', emp.apellidos)::text AS entidad,
    TO_CHAR(de.fecha_vencimiento, 'YYYY-MM-DD')::text AS fecha_vencimiento,
    (de.fecha_vencimiento - CURRENT_DATE)::int AS dias_restantes,
    NULL::int AS stock_actual,
    NULL::int AS stock_minimo,
    NULL::text AS unidad_medida,
    'dashboard.html'::text AS destino_url
  FROM documentos_empleado de
  JOIN empleados emp ON de.empleado_id = emp.id
  WHERE de.fecha_vencimiento <= CURRENT_DATE + 30

  UNION ALL

  SELECT
    ('EXTINTOR_' || ex.id || '_' || TO_CHAR(ex.fecha_vencimiento, 'YYYYMMDD')) AS alerta_key,
    'EXTINTOR'::text AS categoria,
    CONCAT('Extintor ', ex.codigo, ' (', ex.tipo_agente, ')')::text AS titulo_doc,
    COALESCE(CONCAT(e.tipo, ' ', e.placa), ex.ubicacion_alterna, 'Sin asignar')::text AS entidad,
    TO_CHAR(ex.fecha_vencimiento, 'YYYY-MM-DD')::text AS fecha_vencimiento,
    (ex.fecha_vencimiento - CURRENT_DATE)::int AS dias_restantes,
    NULL::int AS stock_actual,
    NULL::int AS stock_minimo,
    NULL::text AS unidad_medida,
    'extintores.html'::text AS destino_url
  FROM extintores ex
  LEFT JOIN equipos e ON ex.equipo_id = e.id
  WHERE ex.fecha_vencimiento <= CURRENT_DATE + 30

  UNION ALL

  SELECT
    ('REPUESTO_' || r.id || '_' || COALESCE(r.stock_actual, 0)) AS alerta_key,
    'STOCK_BAJO'::text AS categoria,
    CONCAT(r.codigo, ' - ', r.nombre)::text AS titulo_doc,
    COALESCE(NULLIF(TRIM(r.ubicacion), ''), 'Almacén / Bodega')::text AS entidad,
    TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD')::text AS fecha_vencimiento,
    0::int AS dias_restantes,
    COALESCE(r.stock_actual, 0)::int AS stock_actual,
    COALESCE(r.stock_minimo, 5)::int AS stock_minimo,
    COALESCE(r.unidad_medida, 'unidades')::text AS unidad_medida,
    'dashboard.html'::text AS destino_url
  FROM repuestos r
  WHERE COALESCE(r.stock_actual, 0) <= COALESCE(r.stock_minimo, 5)
`;

// GET - Alertas de vencimiento (documentos vencidos y por vencer en <= 30 días)
router.get('/vencimientos', async (req, res) => {
    try {
        const { rows } = await pool.query(`
            SELECT categoria AS tipo, entidad AS entidad_nombre, titulo_doc AS documento,
                   fecha_vencimiento, dias_restantes
            FROM (${SQL_ALERTAS_ACTIVAS}) a
            WHERE categoria <> 'STOCK_BAJO'
            ORDER BY dias_restantes ASC
        `);
        res.json(rows);
    } catch (error) {
        console.error('Error en alertas:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET - Resumen de alertas
router.get('/resumen', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                COUNT(*)::int AS total,
                COUNT(CASE WHEN dias_restantes <= 7 THEN 1 END)::int AS urgentes,
                COUNT(CASE WHEN dias_restantes > 7 AND dias_restantes <= 15 THEN 1 END)::int AS proximas
            FROM (${SQL_ALERTAS_ACTIVAS}) todas
            WHERE categoria <> 'STOCK_BAJO'
        `);
        res.json(result.rows[0] || { total: 0, urgentes: 0, proximas: 0 });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Centro de notificaciones In-App (campana superior)
router.get('/notificaciones', async (req, res) => {
    const usuarioId = Number(req.user?.id || req.user?.userId || 0);
    try {
        const { rows } = await pool.query(`
            SELECT a.*, (nl.id IS NOT NULL) AS leida
            FROM (${SQL_ALERTAS_ACTIVAS}) a
            LEFT JOIN notificaciones_leidas nl
              ON nl.alerta_key = a.alerta_key AND nl.usuario_id = $1
            ORDER BY (nl.id IS NOT NULL) ASC, a.dias_restantes ASC
        `, [usuarioId]);

        const notificaciones = rows.map(r => {
            if (r.categoria === 'STOCK_BAJO') {
                const agotado = Number(r.stock_actual) <= 0;
                return {
                    alerta_key: r.alerta_key,
                    categoria: 'STOCK_BAJO',
                    severidad: agotado ? 'VENCIDO' : 'POR_VENCER',
                    titulo: agotado ? `Repuesto Agotado: ${r.titulo_doc}` : `Alerta de Stock Bajo: ${r.titulo_doc}`,
                    detalle: `Quedan ${r.stock_actual} ${r.unidad_medida} (mínimo: ${r.stock_minimo}) · Ubicación: ${r.entidad}`,
                    fecha_vencimiento: r.fecha_vencimiento,
                    dias_restantes: r.dias_restantes,
                    leida: r.leida,
                    destino_url: r.destino_url
                };
            }

            const vencido = r.dias_restantes < 0;
            const diasAbs = Math.abs(r.dias_restantes);
            const estadoTexto = vencido
                ? `Vencido hace ${diasAbs} ${diasAbs === 1 ? 'día' : 'días'}`
                : r.dias_restantes === 0
                    ? 'Vence hoy'
                    : `Vence en ${diasAbs} ${diasAbs === 1 ? 'día' : 'días'}`;

            return {
                alerta_key: r.alerta_key,
                categoria: r.categoria,
                severidad: vencido ? 'VENCIDO' : 'POR_VENCER',
                titulo: vencido ? `Alerta Vencida: ${r.titulo_doc}` : `Próximo a Vencer: ${r.titulo_doc}`,
                detalle: `${r.entidad} — ${estadoTexto} (${r.fecha_vencimiento})`,
                fecha_vencimiento: r.fecha_vencimiento,
                dias_restantes: r.dias_restantes,
                leida: r.leida,
                destino_url: r.destino_url
            };
        });

        const noLeidas = notificaciones.filter(n => !n.leida).length;
        res.json({ total: notificaciones.length, no_leidas: noLeidas, notificaciones });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Marcar una o todas las notificaciones como leídas
router.post('/marcar-leidas', async (req, res) => {
    const usuarioId = Number(req.user?.id || req.user?.userId || 0);
    const keys = Array.isArray(req.body?.keys) ? req.body.keys : [];
    try {
        if (keys.length > 0) {
            await pool.query(`
                INSERT INTO notificaciones_leidas (usuario_id, alerta_key)
                SELECT $1, UNNEST($2::text[])
                ON CONFLICT (usuario_id, alerta_key) DO NOTHING
            `, [usuarioId, keys]);
        } else {
            await pool.query(`
                INSERT INTO notificaciones_leidas (usuario_id, alerta_key)
                SELECT $1, a.alerta_key
                FROM (${SQL_ALERTAS_ACTIVAS}) a
                ON CONFLICT (usuario_id, alerta_key) DO NOTHING
            `, [usuarioId]);
        }
        res.json({ ok: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== DESTINATARIOS SMS ====================

router.get('/destinatarios', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, nombre, telefono, cargo, activo, created_at
             FROM destinatarios_alertas
             ORDER BY id ASC`
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/destinatarios', async (req, res) => {
    const { nombre, telefono, cargo } = req.body;
    if (!nombre || !telefono) {
        return res.status(400).json({ error: 'Nombre y teléfono son obligatorios' });
    }
    const telNorm = telefono.startsWith('+') ? telefono.trim() : `+57${telefono.replace(/\D/g, '')}`;
    try {
        const { rows } = await pool.query(
            `INSERT INTO destinatarios_alertas (nombre, telefono, cargo, activo)
             VALUES ($1, $2, $3, true)
             RETURNING *`,
            [nombre.trim(), telNorm, cargo ? cargo.trim() : null]
        );
        res.status(201).json(rows[0]);
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Ese número de celular ya está inscrito' });
        }
        res.status(500).json({ error: error.message });
    }
});

router.patch('/destinatarios/:id', async (req, res) => {
    const { id } = req.params;
    const { activo, nombre, cargo } = req.body;
    try {
        const { rows } = await pool.query(
            `UPDATE destinatarios_alertas
             SET activo = COALESCE($1, activo),
                 nombre = COALESCE($2, nombre),
                 cargo  = COALESCE($3, cargo)
             WHERE id = $4
             RETURNING *`,
            [activo, nombre, cargo, id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Destinatario no encontrado' });
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/destinatarios/:id', async (req, res) => {
    try {
        const { rowCount } = await pool.query(
            `DELETE FROM destinatarios_alertas WHERE id = $1`,
            [req.params.id]
        );
        if (rowCount === 0) return res.status(404).json({ error: 'Destinatario no encontrado' });
        res.json({ message: 'Destinatario eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/test-sms', async (req, res) => {
    const { telefono, mensaje } = req.body;
    if (!telefono) return res.status(400).json({ error: 'Debes indicar un número de teléfono' });
    try {
        const sid = await enviarSMS(
            telefono,
            mensaje || 'ARECONSA: Mensaje de prueba del sistema de alertas SOAT y Tecnomecanica.'
        );
        res.json({ ok: true, sid, modo: process.env.SMS_MODE || 'simulado' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/ejecutar-sms', async (req, res) => {
    const dias = Number(req.body.dias) || 30;
    try {
        const resultado = await ejecutarAlertasSMS(dias);
        res.json({ ok: true, ...resultado, modo: process.env.SMS_MODE || 'simulado' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/sms-log', async (req, res) => {
    try {
        const { rows } = await pool.query(`
            SELECT l.id, l.telefono, l.mensaje, l.estado, l.twilio_sid,
                   l.error_detalle, l.fecha_envio, l.created_at,
                   d.nombre AS destinatario_nombre
            FROM sms_envios_log l
            LEFT JOIN destinatarios_alertas d ON l.destinatario_id = d.id
            ORDER BY l.created_at DESC
            LIMIT 50
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
