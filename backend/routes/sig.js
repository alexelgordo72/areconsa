const express = require('express');
const router = express.Router();
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

router.get('/procesos', async (req, res) => {
    try {
        const { rows: procesos } = await pool.query(
            'SELECT * FROM procesos_sig WHERE activo = TRUE ORDER BY orden ASC'
        );
        const { rows: docs } = await pool.query(
            `SELECT id, proceso_codigo, seccion, codigo, nombre, version AS ver,
                    TO_CHAR(fecha_revision, 'YYYY-MM-DD') AS rev,
                    TO_CHAR(fecha_actualizacion, 'YYYY-MM-DD') AS act,
                    lider_documento AS lider, entidad_emisora AS entidad,
                    estado, doc_relacionado AS rel, ruta_archivo
             FROM documentos_sig ORDER BY codigo ASC`
        );

        const resultado = procesos.map(p => ({
            id: p.codigo.toLowerCase(),
            codigo: p.codigo,
            nombre: p.nombre,
            tipo: p.categoria,
            tipoLabel: p.tipo_label,
            lider: p.lider,
            objetivo: p.objetivo,
            alcance: p.alcance,
            sipoc: {
                proveedores: p.proveedores,
                entradas: p.entradas,
                actividades: p.actividades,
                salidas: p.salidas,
                clientes: p.clientes
            },
            referencias: docs.filter(d => d.proceso_codigo === p.codigo && d.seccion === 'REFERENCIA'),
            documentos: docs.filter(d => d.proceso_codigo === p.codigo && d.seccion === 'DOCUMENTO'),
            formatos: docs.filter(d => d.proceso_codigo === p.codigo && d.seccion === 'FORMATO')
        }));

        res.json({ ok: true, total: resultado.length, procesos: resultado });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.get('/organigrama', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM cargos_organigrama ORDER BY orden ASC');
        res.json({ ok: true, cargos: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

module.exports = router;
