const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');
const pool = require('../utils/database');
const { queryWithIsoAudit } = require('../utils/isoAuditContext');

router.use(authMiddleware);

// Bitácora de auditoría (7.5.3 / 8.5.6) - solo SUPERUSUARIO / ADMINISTRADOR
router.get('/audit-log', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { tabla, usuario, desde, hasta, limit = 100 } = req.query;
    const conds = [];
    const params = [];

    if (tabla) {
        params.push(String(tabla).trim());
        conds.push(`tabla_afectada = $${params.length}`);
    }
    if (usuario) {
        params.push(`%${String(usuario).trim()}%`);
        conds.push(`usuario_app ILIKE $${params.length}`);
    }
    if (desde) {
        params.push(String(desde).trim());
        conds.push(`occurred_at >= $${params.length}::timestamptz`);
    }
    if (hasta) {
        params.push(String(hasta).trim());
        conds.push(`occurred_at <= $${params.length}::timestamptz`);
    }

    const lim = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 500);
    params.push(lim);

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    try {
        const { rows } = await pool.query(
            `SELECT * FROM iso_audit_log ${where} ORDER BY occurred_at DESC, id DESC LIMIT $${params.length}`,
            params
        );
        res.json({ items: rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Control de información documentada (7.5)
router.get('/documentos', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT * FROM iso_documentos_control ORDER BY codigo_doc ASC`
        );
        res.json({ items: rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/documentos', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const {
        codigo_doc, titulo, proceso_area, clausula_iso,
        version = '1.0', estado = 'VIGENTE', elaboro, aprobo,
        fecha_vigencia, fecha_revision, ruta_evidencia, motivo_cambio
    } = req.body || {};

    if (!codigo_doc || !titulo || !proceso_area || !clausula_iso) {
        return res.status(400).json({ error: 'codigo_doc, titulo, proceso_area y clausula_iso son obligatorios' });
    }

    try {
        const { rows } = await queryWithIsoAudit(
            req,
            `INSERT INTO iso_documentos_control
             (codigo_doc, titulo, proceso_area, clausula_iso, version, estado, elaboro, aprobo, fecha_vigencia, fecha_revision, ruta_evidencia)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
             RETURNING *`,
            [
                String(codigo_doc).trim().toUpperCase(),
                String(titulo).trim(),
                String(proceso_area).trim(),
                String(clausula_iso).trim(),
                String(version).trim(),
                String(estado).trim().toUpperCase(),
                elaboro || null,
                aprobo || null,
                fecha_vigencia || null,
                fecha_revision || null,
                ruta_evidencia || null
            ],
            motivo_cambio || 'Alta documento ISO 9001:2026'
        );
        res.status(201).json({ item: rows[0] });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Riesgos y Oportunidades separados (6.1.1 - 6.1.3 / 2026)
router.get('/riesgos-oportunidades', async (req, res) => {
    const tipo = req.query.tipo ? String(req.query.tipo).trim().toUpperCase() : null;
    try {
        const { rows } = tipo
            ? await pool.query(
                `SELECT * FROM iso_riesgos_oportunidades WHERE tipo = $1 ORDER BY nivel_prioridad DESC, id DESC`,
                [tipo]
            )
            : await pool.query(
                `SELECT * FROM iso_riesgos_oportunidades ORDER BY nivel_prioridad DESC, id DESC`
            );
        res.json({ items: rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/riesgos-oportunidades', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const {
        tipo, proceso_area, clausula_iso, descripcion,
        factor_climatico_contexto = false, probabilidad = 3, impacto = 3,
        accion_plan, responsable, fecha_compromiso, estado = 'ABIERTA', motivo_cambio
    } = req.body || {};

    if (!tipo || !proceso_area || !clausula_iso || !descripcion || !accion_plan) {
        return res.status(400).json({ error: 'Faltan campos obligatorios para riesgo/oportunidad' });
    }

    try {
        const { rows } = await queryWithIsoAudit(
            req,
            `INSERT INTO iso_riesgos_oportunidades
             (tipo, proceso_area, clausula_iso, descripcion, factor_climatico_contexto, probabilidad, impacto, accion_plan, responsable, fecha_compromiso, estado)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
             RETURNING *`,
            [
                String(tipo).trim().toUpperCase(),
                String(proceso_area).trim(),
                String(clausula_iso).trim(),
                String(descripcion).trim(),
                Boolean(factor_climatico_contexto),
                Number(probabilidad),
                Number(impacto),
                String(accion_plan).trim(),
                responsable || null,
                fecha_compromiso || null,
                String(estado).trim().toUpperCase()
            ],
            motivo_cambio || 'Registro riesgo/oportunidad ISO 9001:2026'
        );
        res.status(201).json({ item: rows[0] });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// No conformidades y acciones correctivas (8.7 / 10.2)
router.get('/no-conformidades', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT * FROM iso_no_conformidades ORDER BY fecha_deteccion DESC, id DESC`
        );
        res.json({ items: rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/no-conformidades', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const {
        codigo_nc, origen = 'OPERACION', proceso_area, clausula_iso,
        referencia_entidad, descripcion, contencion_inmediata, causa_raiz,
        accion_correctiva, responsable, fecha_deteccion, motivo_cambio
    } = req.body || {};

    if (!codigo_nc || !proceso_area || !clausula_iso || !descripcion) {
        return res.status(400).json({ error: 'codigo_nc, proceso_area, clausula_iso y descripcion son obligatorios' });
    }

    try {
        const { rows } = await queryWithIsoAudit(
            req,
            `INSERT INTO iso_no_conformidades
             (codigo_nc, origen, proceso_area, clausula_iso, referencia_entidad, descripcion, contencion_inmediata, causa_raiz, accion_correctiva, responsable, fecha_deteccion)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,COALESCE($11::date, CURRENT_DATE))
             RETURNING *`,
            [
                String(codigo_nc).trim().toUpperCase(),
                String(origen).trim().toUpperCase(),
                String(proceso_area).trim(),
                String(clausula_iso).trim(),
                referencia_entidad || null,
                String(descripcion).trim(),
                contencion_inmediata || null,
                causa_raiz || null,
                accion_correctiva || null,
                responsable || null,
                fecha_deteccion || null
            ],
            motivo_cambio || 'Apertura NC ISO 9001:2026'
        );
        res.status(201).json({ item: rows[0] });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.patch('/no-conformidades/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    const { id } = req.params;
    const {
        contencion_inmediata, causa_raiz, accion_correctiva,
        responsable, fecha_cierre, eficacia_verificada, estado, motivo_cambio
    } = req.body || {};

    try {
        const { rows } = await queryWithIsoAudit(
            req,
            `UPDATE iso_no_conformidades
             SET contencion_inmediata = COALESCE($1, contencion_inmediata),
                 causa_raiz           = COALESCE($2, causa_raiz),
                 accion_correctiva    = COALESCE($3, accion_correctiva),
                 responsable          = COALESCE($4, responsable),
                 fecha_cierre         = COALESCE($5::date, fecha_cierre),
                 eficacia_verificada  = COALESCE($6, eficacia_verificada),
                 estado               = COALESCE($7, estado)
             WHERE id = $8
             RETURNING *`,
            [
                contencion_inmediata ?? null,
                causa_raiz ?? null,
                accion_correctiva ?? null,
                responsable ?? null,
                fecha_cierre ?? null,
                eficacia_verificada ?? null,
                estado ? String(estado).trim().toUpperCase() : null,
                id
            ],
            motivo_cambio || 'Actualización NC ISO 9001:2026'
        );
        if (!rows.length) return res.status(404).json({ error: 'No conformidad no encontrada' });
        res.json({ item: rows[0] });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});


// Plan de implementación ISO 9001:2026 (Checklist trazable)
router.get('/plan-implementacion', async (req, res) => {
    try {
        const { fase, estado } = req.query;
        const conds = [];
        const params = [];
        if (fase) { params.push(Number(fase)); conds.push(`fase = $${params.length}`); }
        if (estado) { params.push(estado); conds.push(`estado = $${params.length}`); }
        const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
        const { rows } = await pool.query(
            `SELECT p.*, (SELECT COUNT(*)::int FROM iso_plan_tareas t WHERE t.plan_id=p.id) AS tareas_total, (SELECT COUNT(*)::int FROM iso_plan_tareas t WHERE t.plan_id=p.id AND t.completada) AS tareas_ok FROM iso_plan_implementacion p ${where} ORDER BY p.fase ASC, p.semana_inicio ASC, p.id ASC`,
            params
        );
        const total = rows.length;
        const completadas = rows.filter(r => r.estado === 'COMPLETADO').length;
        res.json({
            resumen: {
                total,
                completadas,
                porcentaje: total ? Math.round((completadas / total) * 100) : 0
            },
            rows
        });
    } catch (err) {
        console.error('Error GET /api/iso/plan-implementacion:', err);
        res.status(500).json({ error: 'Error consultando plan de implementación' });
    }
});

router.patch('/plan-implementacion/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    try {
        const { id } = req.params;
        const { estado, responsable, evidencia_ref, observaciones, motivo_cambio } = req.body;
        const fechaCierre = estado === 'COMPLETADO' ? new Date() : null;
        const { rows } = await queryWithIsoAudit(
            req,
            `UPDATE iso_plan_implementacion
             SET estado = COALESCE($1, estado),
                 responsable = COALESCE($2, responsable),
                 evidencia_ref = COALESCE($3, evidencia_ref),
                 observaciones = COALESCE($4, observaciones),
                 fecha_cierre = CASE WHEN $1 = 'COMPLETADO' THEN COALESCE(fecha_cierre, $5) WHEN $1 IS NOT NULL THEN NULL ELSE fecha_cierre END,
                 updated_at = NOW()
             WHERE id = $6
             RETURNING *`,
            [estado || null, responsable ?? null, evidencia_ref ?? null, observaciones ?? null, fechaCierre, id],
            motivo_cambio || `Actualización hito plan ISO #${id}`
        );
        if (!rows.length) return res.status(404).json({ error: 'Hito no encontrado' });
        res.json(rows[0]);
    } catch (err) {
        console.error('Error PATCH /api/iso/plan-implementacion/:id:', err);
        res.status(500).json({ error: 'Error actualizando hito del plan' });
    }
});


// Subtareas guiadas del plan de implementación ISO 9001:2026
router.get('/plan-implementacion/:id/tareas', async (req, res) => {
    try {
        const planId = Number(req.params.id);
        if (!Number.isInteger(planId) || planId <= 0)
            return res.status(400).json({ error: 'ID inválido' });
        const hito = await pool.query(
            `SELECT * FROM iso_plan_implementacion WHERE id = $1`, [planId]);
        if (!hito.rows.length)
            return res.status(404).json({ error: 'Hito no encontrado' });
        const t = await pool.query(
            `SELECT * FROM iso_plan_tareas WHERE plan_id = $1 ORDER BY orden ASC`, [planId]);
        res.json({ hito: hito.rows[0], tareas: t.rows });
    } catch (err) {
        console.error('Error GET tareas plan:', err);
        res.status(500).json({ error: 'Error consultando subtareas' });
    }
});

router.patch('/plan-tareas/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0)
            return res.status(400).json({ error: 'ID inválido' });
        const { completada, evidencia_ref, nota, motivo_cambio } = req.body;
        const flag = typeof completada === 'boolean' ? completada : null;
        const { rows } = await queryWithIsoAudit(
            req,
            `UPDATE iso_plan_tareas
             SET completada = COALESCE($1, completada),
                 evidencia_ref = COALESCE($2, evidencia_ref),
                 nota = COALESCE($3, nota),
                 fecha_cierre = CASE WHEN $1 = TRUE THEN COALESCE(fecha_cierre, NOW())
                                     WHEN $1 = FALSE THEN NULL ELSE fecha_cierre END,
                 updated_at = NOW()
             WHERE id = $4 RETURNING *`,
            [flag, evidencia_ref ?? null, nota ?? null, id],
            motivo_cambio || `Actualización paso plan ISO #${id}`
        );
        if (!rows.length)
            return res.status(404).json({ error: 'Paso no encontrado' });
        const t = rows[0];
        if (t.completada) {
            await queryWithIsoAudit(
                req,
                `UPDATE iso_plan_implementacion
                 SET estado = 'EN_PROCESO', updated_at = NOW()
                 WHERE id = $1 AND estado = 'PENDIENTE'`,
                [t.plan_id],
                `Inicio automático por paso #${t.orden}`
            );
        }
        const st = await pool.query(
            `SELECT p.estado AS hito_estado, COUNT(x.id)::int AS total,
                    COUNT(x.id) FILTER (WHERE x.completada)::int AS ok
             FROM iso_plan_implementacion p
             LEFT JOIN iso_plan_tareas x ON x.plan_id = p.id
             WHERE p.id = $1 GROUP BY p.estado`, [t.plan_id]);
        res.json({ tarea: t, ...st.rows[0] });
    } catch (err) {
        console.error('Error PATCH plan-tareas:', err);
        res.status(500).json({ error: 'Error actualizando paso' });
    }
});

module.exports = router;
