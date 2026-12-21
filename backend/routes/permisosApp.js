const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'areconsadb',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
});

const JWT_SECRET = process.env.JWT_SECRET || 'areconsa_super_secret_key_2025_Gonda0216';

async function requireAuth(req, res, next) {
    try {
        const auth = req.headers.authorization || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
        if (!token) return res.status(401).json({ error: 'Token requerido.' });
        const decoded = jwt.verify(token, JWT_SECRET);
        const uRes = await pool.query(
            'SELECT id, email, perfil, nombres, apellidos, activo FROM usuarios WHERE id = $1',
            [decoded.id]
        );
        if (uRes.rows.length === 0 || !uRes.rows[0].activo) {
            return res.status(401).json({ error: 'Usuario inválido o inactivo.' });
        }
        req.authUser = uRes.rows[0];
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Token inválido o expirado.' });
    }
}

function requireSuperusuario(req, res, next) {
    if (!req.authUser || String(req.authUser.perfil || '').toUpperCase() !== 'SUPERUSUARIO') {
        return res.status(403).json({ error: 'Acceso exclusivo para SUPERUSUARIO.' });
    }
    next();
}

router.use(requireAuth);

// 1. Módulos permitidos para el usuario que inicia sesión
router.get('/mis-modulos', async (req, res) => {
    try {
        const { id, perfil } = req.authUser;
        if (String(perfil || '').toUpperCase() === 'SUPERUSUARIO') {
            const all = await pool.query('SELECT codigo, nombre, nav_id, categoria FROM app_modulos WHERE activo = true ORDER BY orden');
            return res.json({ perfil, modulos: all.rows });
        }

        const perms = await pool.query(`
            SELECT m.codigo, m.nombre, m.nav_id, m.categoria
            FROM app_permisos_usuario p
            JOIN app_modulos m ON m.codigo = p.modulo_codigo
            WHERE p.usuario_id = $1 AND p.permitido = true AND m.activo = true
            ORDER BY m.orden
        `, [id]);

        res.json({ perfil, modulos: perms.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Matriz completa de usuarios x módulos (solo SUPERUSUARIO)
router.get('/matriz', requireSuperusuario, async (req, res) => {
    try {
        const [modulosRes, usuariosRes, permsRes] = await Promise.all([
            pool.query('SELECT codigo, nombre, nav_id, categoria, orden FROM app_modulos WHERE activo = true ORDER BY orden'),
            pool.query('SELECT id, email, nombres, apellidos, perfil, activo FROM usuarios ORDER BY perfil, nombres, apellidos'),
            pool.query('SELECT usuario_id, modulo_codigo, permitido FROM app_permisos_usuario')
        ]);

        const mapa = {};
        for (const p of permsRes.rows) {
            if (!mapa[p.usuario_id]) mapa[p.usuario_id] = {};
            mapa[p.usuario_id][p.modulo_codigo] = p.permitido;
        }

        res.json({
            modulos: modulosRes.rows,
            usuarios: usuariosRes.rows.map(u => ({
                ...u,
                permisos: mapa[u.id] || {}
            }))
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Guardar permisos y perfil de un usuario (solo SUPERUSUARIO)
router.put('/usuario/:id', requireSuperusuario, async (req, res) => {
    const client = await pool.connect();
    try {
        const usuarioId = Number(req.params.id);
        const { permisos, perfil, activo } = req.body;

        await client.query('BEGIN');

        if (perfil || typeof activo === 'boolean') {
            await client.query(
                `UPDATE usuarios
                 SET perfil = COALESCE($1, perfil),
                     activo = COALESCE($2, activo)
                 WHERE id = $3`,
                [perfil || null, typeof activo === 'boolean' ? activo : null, usuarioId]
            );
        }

        if (permisos && typeof permisos === 'object') {
            for (const [moduloCodigo, permitido] of Object.entries(permisos)) {
                await client.query(`
                    INSERT INTO app_permisos_usuario (usuario_id, modulo_codigo, permitido, updated_at)
                    VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
                    ON CONFLICT (usuario_id, modulo_codigo) DO UPDATE
                    SET permitido = EXCLUDED.permitido,
                        updated_at = CURRENT_TIMESTAMP
                `, [usuarioId, moduloCodigo, !!permitido]);
            }
        }

        await client.query('COMMIT');
        res.json({ ok: true, usuario_id: usuarioId });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

module.exports = router;
