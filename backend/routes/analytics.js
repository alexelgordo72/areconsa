const fs = require('fs');
const path = require('path');
const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');

const ANALYTICS_URL = (process.env.ANALYTICS_URL || 'http://127.0.0.1:8090').replace(/\/$/, '');
const ENV_PATH = path.resolve(__dirname, '../../analytics/.env');
const ADMINS = [ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR];

function getInternalToken() {
    if (process.env.ANALYTICS_INTERNAL_TOKEN) return process.env.ANALYTICS_INTERNAL_TOKEN;
    try {
        const m = fs.readFileSync(ENV_PATH, 'utf8').match(/^INTERNAL_TOKEN=(.+)$/m);
        return m ? m[1].trim() : '';
    } catch (_) { return ''; }
}

function hdrs(req) {
    const u = req.user || {};
    const raw = String(u.username || u.email || u.nombre || u.id || 'sistema');
    const safe = raw.replace(/[^\x20-\x7E]/g, '').slice(0, 80) || 'sistema';
    return { 'X-Internal-Token': getInternalToken(), 'X-User': safe };
}

router.use(authMiddleware);

router.get('/health', checkRole(ADMINS), async (req, res) => {
    try {
        const r = await fetch(`${ANALYTICS_URL}/health`, { signal: AbortSignal.timeout(8000) });
        const d = await r.json().catch(() => ({}));
        res.status(r.status).json(d);
    } catch (e) {
        console.error('Error analytics health:', e.message);
        res.status(502).json({ error: 'Servicio analítico no disponible' });
    }
});

router.get('/combustible/latest', checkRole(ADMINS), async (req, res) => {
    try {
        const r = await fetch(`${ANALYTICS_URL}/api/v1/ml/combustible/latest`, {
            headers: hdrs(req), signal: AbortSignal.timeout(10000),
        });
        const d = await r.json().catch(() => ({}));
        res.status(r.status).json(d);
    } catch (e) {
        console.error('Error analytics latest:', e.message);
        res.status(502).json({ error: 'Error consultando última corrida ML' });
    }
});

router.post('/combustible/run', checkRole(ADMINS), async (req, res) => {
    try {
        const raw = (req.body && req.body.saldo_inicial !== undefined)
            ? req.body.saldo_inicial : req.query.saldo_inicial;
        const si = (raw === undefined || raw === '') ? 0 : Number(raw);
        if (!Number.isFinite(si)) return res.status(400).json({ error: 'saldo_inicial inválido' });
        const url = `${ANALYTICS_URL}/api/v1/ml/combustible/run?saldo_inicial=${encodeURIComponent(si)}`;
        const r = await fetch(url, {
            method: 'POST', headers: hdrs(req), signal: AbortSignal.timeout(45000),
        });
        const d = await r.json().catch(() => ({}));
        res.status(r.status).json(d);
    } catch (e) {
        console.error('Error analytics run:', e.message);
        res.status(502).json({ error: 'Error ejecutando ML de combustible' });
    }
});

router.get('/combustible/export/:fmt', checkRole(ADMINS), async (req, res) => {
    try {
        const fmt = String(req.params.fmt || '').toLowerCase();
        if (fmt !== 'xlsx' && fmt !== 'pdf') return res.status(400).json({ error: 'Formato inválido (xlsx|pdf)' });
        const hasRid = req.query.run_id !== undefined && req.query.run_id !== '';
        const rid = hasRid ? Number(req.query.run_id) : null;
        if (rid !== null && (!Number.isInteger(rid) || rid <= 0)) {
            return res.status(400).json({ error: 'run_id inválido' });
        }
        const qs = rid !== null ? `?run_id=${rid}` : '';
        const r = await fetch(`${ANALYTICS_URL}/api/v1/export/combustible/${fmt}${qs}`, {
            headers: hdrs(req), signal: AbortSignal.timeout(45000),
        });
        if (!r.ok) return res.status(r.status).json({ error: `Error exportando ${fmt.toUpperCase()}` });
        const ct = r.headers.get('content-type');
        const cd = r.headers.get('content-disposition');
        const sha = r.headers.get('x-sha256');
        if (ct) res.setHeader('Content-Type', ct);
        if (cd) res.setHeader('Content-Disposition', cd);
        if (sha) res.setHeader('X-SHA256', sha);
        res.send(Buffer.from(await r.arrayBuffer()));
    } catch (e) {
        console.error('Error analytics export:', e.message);
        res.status(502).json({ error: 'Error descargando reporte' });
    }
});


router.post('/ai/preaudit', checkRole(ADMINS), async (req, res) => {
    try {
        const r = await fetch(`${ANALYTICS_URL}/api/v1/ai/preaudit`, {
            method: 'POST', headers: hdrs(req), signal: AbortSignal.timeout(60000),
        });
        res.status(r.status).json(await r.json().catch(() => ({})));
    } catch (e) { console.error('ai preaudit:', e.message); res.status(502).json({ error: 'Error ejecutando pre-auditoría IA' }); }
});

router.post('/ai/nc/:codigo', checkRole(ADMINS), async (req, res) => {
    try {
        const cod = String(req.params.codigo || '').trim();
        if (!/^[A-Za-z0-9_-]{3,40}$/.test(cod)) return res.status(400).json({ error: 'codigo_nc inválido' });
        const r = await fetch(`${ANALYTICS_URL}/api/v1/ai/nc/${encodeURIComponent(cod)}`, {
            method: 'POST', headers: hdrs(req), signal: AbortSignal.timeout(60000),
        });
        res.status(r.status).json(await r.json().catch(() => ({})));
    } catch (e) { console.error('ai nc:', e.message); res.status(502).json({ error: 'Error analizando NC con IA' }); }
});

router.post('/ai/combustible/narrative', checkRole(ADMINS), async (req, res) => {
    try {
        const raw = (req.body && req.body.run_id !== undefined) ? req.body.run_id : req.query.run_id;
        const rid = (raw !== undefined && raw !== null && raw !== '') ? Number(raw) : null;
        if (rid !== null && (!Number.isInteger(rid) || rid <= 0)) return res.status(400).json({ error: 'run_id inválido' });
        const qs = rid !== null ? `?run_id=${rid}` : '';
        const r = await fetch(`${ANALYTICS_URL}/api/v1/ai/combustible/narrative${qs}`, {
            method: 'POST', headers: hdrs(req), signal: AbortSignal.timeout(60000),
        });
        res.status(r.status).json(await r.json().catch(() => ({})));
    } catch (e) { console.error('ai narrative:', e.message); res.status(502).json({ error: 'Error generando narrativa IA' }); }
});

router.get('/ai/runs', checkRole(ADMINS), async (req, res) => {
    try {
        const lim = Math.max(1, Math.min(Number(req.query.limit || 20) || 20, 100));
        const r = await fetch(`${ANALYTICS_URL}/api/v1/ai/runs?limit=${lim}`, {
            headers: hdrs(req), signal: AbortSignal.timeout(10000),
        });
        res.status(r.status).json(await r.json().catch(() => ({})));
    } catch (e) { console.error('ai runs:', e.message); res.status(502).json({ error: 'Error consultando historial IA' }); }
});

router.patch('/ai/runs/:id', checkRole(ADMINS), async (req, res) => {
    try {
        const id = Number(req.params.id);
        const est = String((req.body && req.body.estado_revision) || '').trim().toUpperCase();
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'id inválido' });
        if (!['APROBADO', 'DESCARTADO', 'BORRADOR'].includes(est)) return res.status(400).json({ error: 'estado_revision inválido' });
        const r = await fetch(`${ANALYTICS_URL}/api/v1/ai/runs/${id}`, {
            method: 'PATCH', headers: { ...hdrs(req), 'Content-Type': 'application/json' },
            body: JSON.stringify({ estado_revision: est }), signal: AbortSignal.timeout(10000),
        });
        res.status(r.status).json(await r.json().catch(() => ({})));
    } catch (e) { console.error('ai review:', e.message); res.status(502).json({ error: 'Error actualizando revisión IA' }); }
});

module.exports = router;
