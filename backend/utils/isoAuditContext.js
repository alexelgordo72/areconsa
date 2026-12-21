const pool = require('./database');

function extractActor(req) {
    const u = req?.user || {};
    const login =
        u.usuario ||
        u.username ||
        u.email ||
        u.nombre ||
        (u.id ? `user_id:${u.id}` : 'anonymous');
    const ip =
        (req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim() ||
        req?.ip ||
        req?.socket?.remoteAddress ||
        'local';
    const reason = String(
        req?.headers?.['x-change-reason'] ||
        req?.body?.motivo_cambio ||
        req?.body?.change_reason ||
        ''
    ).trim();
    return { login: String(login), ip: String(ip), reason };
}

/**
 * Ejecuta una consulta de escritura dentro de una transacción con contexto ISO 9001:2026
 * para que fn_iso_audit_trigger() capture usuario_app, ip_origen y motivo_cambio.
 */
async function queryWithIsoAudit(req, sql, params = [], explicitReason = '') {
    const { login, ip, reason } = extractActor(req);
    const finalReason = String(explicitReason || reason || '').trim();
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query("SELECT set_config('app.current_user_login', $1, true)", [login]);
        await client.query("SELECT set_config('app.client_ip', $1, true)", [ip]);
        await client.query("SELECT set_config('app.change_reason', $1, true)", [finalReason]);
        const result = await client.query(sql, params);
        await client.query('COMMIT');
        return result;
    } catch (err) {
        try { await client.query('ROLLBACK'); } catch (_) {}
        throw err;
    } finally {
        client.release();
    }
}

module.exports = { extractActor, queryWithIsoAudit };
