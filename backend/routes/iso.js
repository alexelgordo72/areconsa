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

module.exports = router;
