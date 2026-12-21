const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');
const { queryWithIsoAudit } = require('../utils/isoAuditContext');

router.use(authMiddleware);

// GET - Documentos de un equipo
router.get('/equipo/:equipoId', async (req, res) => {
    const { equipoId } = req.params;
    try {
        const result = await pool.query(
            'SELECT * FROM documentos_equipo WHERE equipo_id = $1 ORDER BY fecha_vencimiento ASC',
            [equipoId]
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Agregar documento a equipo (ISO 9001:2026 auditado)
router.post('/equipo/:equipoId', async (req, res) => {
    const { equipoId } = req.params;
    const { tipo_documento, numero_documento, fecha_expedicion, fecha_vencimiento, motivo_cambio } = req.body || {};
    if (!tipo_documento || !fecha_vencimiento) {
        return res.status(400).json({ error: 'tipo_documento y fecha_vencimiento son obligatorios' });
    }
    try {
        const result = await queryWithIsoAudit(
            req,
            `INSERT INTO documentos_equipo (equipo_id, tipo_documento, numero_documento, fecha_expedicion, fecha_vencimiento)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [equipoId, tipo_documento, numero_documento || null, fecha_expedicion || null, fecha_vencimiento],
            motivo_cambio || 'Alta documento equipo ISO 9001:2026'
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Eliminar documento de equipo (ISO 9001:2026 auditado)
router.delete('/equipo/:id', async (req, res) => {
    const { id } = req.params;
    const motivo = req.headers['x-change-reason'] || req.body?.motivo_cambio || 'Eliminación documento equipo';
    try {
        const result = await queryWithIsoAudit(
            req,
            'DELETE FROM documentos_equipo WHERE id = $1 RETURNING *',
            [id],
            motivo
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Documento no encontrado' });
        }
        res.json({ message: 'Documento eliminado', id: parseInt(id, 10) });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Eliminar documento de empleado (ISO 9001:2026 auditado)
router.delete('/empleado/:id', async (req, res) => {
    const { id } = req.params;
    const motivo = req.headers['x-change-reason'] || req.body?.motivo_cambio || 'Eliminación documento empleado';
    try {
        const result = await queryWithIsoAudit(
            req,
            'DELETE FROM documentos_empleado WHERE id = $1 RETURNING *',
            [id],
            motivo
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Documento no encontrado' });
        }
        res.json({ message: 'Documento eliminado', id: parseInt(id, 10) });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
