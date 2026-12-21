const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');
const { extractActor, queryWithIsoAudit } = require('../utils/isoAuditContext');

function calcularEstadoVigencia(fechaVencimiento) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const venc = new Date(fechaVencimiento);
  venc.setHours(0, 0, 0, 0);
  const dias = Math.ceil((venc - hoy) / (1000 * 60 * 60 * 24));
  let semaforo = 'VIGENTE';
  if (dias < 0) semaforo = 'VENCIDO';
  else if (dias <= 30) semaforo = 'POR_VENCER';
  return { dias_restantes: dias, semaforo };
}

// ==================== RUTA PÚBLICA (ESCANEO QR CELULAR) ====================
router.get('/publico/:codigo', async (req, res) => {
  const codigo = req.params.codigo.trim().toUpperCase();
  try {
    const { rows } = await pool.query(`
      SELECT ex.*,
             e.placa AS equipo_placa,
             e.tipo AS equipo_tipo,
             TO_CHAR(ex.fecha_compra, 'YYYY-MM-DD') AS fecha_compra_fmt,
             TO_CHAR(ex.fecha_recarga_actual, 'YYYY-MM-DD') AS fecha_recarga_fmt,
             TO_CHAR(ex.fecha_vencimiento, 'YYYY-MM-DD') AS fecha_vencimiento_fmt
      FROM extintores ex
      LEFT JOIN equipos e ON ex.equipo_id = e.id
      WHERE UPPER(ex.codigo) = $1
    `, [codigo]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Extintor no encontrado' });
    }

    const extintor = rows[0];
    const vigencia = calcularEstadoVigencia(extintor.fecha_vencimiento_fmt);

    const { rows: recargas } = await pool.query(`
      SELECT id, tipo_servicio,
             TO_CHAR(fecha_recarga, 'YYYY-MM-DD') AS fecha_recarga,
             TO_CHAR(fecha_vencimiento, 'YYYY-MM-DD') AS fecha_vencimiento,
             proveedor_nombre, numero_certificado, observaciones
      FROM extintores_recargas
      WHERE extintor_id = $1
      ORDER BY fecha_recarga DESC, id DESC
    `, [extintor.id]);

    const { rows: movimientos } = await pool.query(`
      SELECT id, equipo_anterior_desc, equipo_nuevo_desc, motivo, fecha_movimiento
      FROM extintores_movimientos
      WHERE extintor_id = $1
      ORDER BY fecha_movimiento DESC, id DESC
    `, [extintor.id]);

    res.json({
      extintor: { ...extintor, ...vigencia },
      recargas,
      movimientos
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== RUTAS PROTEGIDAS (PANEL ADMIN) ====================
router.use(authMiddleware);

// Catálogos de equipos y proveedores
router.get('/catalogos', async (req, res) => {
  try {
    const { rows: equipos } = await pool.query(
      `SELECT id, placa, tipo FROM equipos ORDER BY placa ASC`
    );
    let proveedores = [];
    try {
      const { rows: provRows } = await pool.query(`SELECT to_jsonb(p) AS data FROM proveedores p`);
      proveedores = provRows.map(r => ({
        id: r.data.id,
        nombre: r.data.nombre || r.data.razon_social || r.data.empresa || `Proveedor #${r.data.id}`
      })).sort((a, b) => a.nombre.localeCompare(b.nombre));
    } catch (_) {
      proveedores = [];
    }
    res.json({ equipos, proveedores });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Listar todos los extintores
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT ex.*,
             e.placa AS equipo_placa,
             e.tipo AS equipo_tipo,
             TO_CHAR(ex.fecha_compra, 'YYYY-MM-DD') AS fecha_compra_fmt,
             TO_CHAR(ex.fecha_recarga_actual, 'YYYY-MM-DD') AS fecha_recarga_fmt,
             TO_CHAR(ex.fecha_vencimiento, 'YYYY-MM-DD') AS fecha_vencimiento_fmt
      FROM extintores ex
      LEFT JOIN equipos e ON ex.equipo_id = e.id
      ORDER BY ex.fecha_vencimiento ASC, ex.codigo ASC
    `);
    const data = rows.map(r => ({
      ...r,
      ...calcularEstadoVigencia(r.fecha_vencimiento_fmt)
    }));
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Detalle con trazabilidad
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT ex.*, e.placa AS equipo_placa, e.tipo AS equipo_tipo,
             TO_CHAR(ex.fecha_compra, 'YYYY-MM-DD') AS fecha_compra_fmt,
             TO_CHAR(ex.fecha_recarga_actual, 'YYYY-MM-DD') AS fecha_recarga_fmt,
             TO_CHAR(ex.fecha_vencimiento, 'YYYY-MM-DD') AS fecha_vencimiento_fmt
      FROM extintores ex
      LEFT JOIN equipos e ON ex.equipo_id = e.id
      WHERE ex.id = $1
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'No encontrado' });

    const { rows: recargas } = await pool.query(`
      SELECT id, tipo_servicio,
             TO_CHAR(fecha_recarga, 'YYYY-MM-DD') AS fecha_recarga,
             TO_CHAR(fecha_vencimiento, 'YYYY-MM-DD') AS fecha_vencimiento,
             proveedor_id, proveedor_nombre, numero_certificado, costo, observaciones
      FROM extintores_recargas WHERE extintor_id = $1 ORDER BY fecha_recarga DESC, id DESC
    `, [req.params.id]);

    const { rows: movimientos } = await pool.query(`
      SELECT * FROM extintores_movimientos WHERE extintor_id = $1 ORDER BY fecha_movimiento DESC, id DESC
    `, [req.params.id]);

    res.json({ extintor: rows[0], recargas, movimientos });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Crear extintor + registrar trazabilidad inicial
router.post('/', async (req, res) => {
  const {
    codigo, tipo_agente, capacidad, marca, serial_fabrica,
    fecha_compra, proveedor_compra_id, proveedor_compra_nombre,
    fecha_recarga_actual, fecha_vencimiento,
    equipo_id, ubicacion_alterna, numero_certificado, costo, observaciones
  } = req.body;

  if (!codigo || !tipo_agente || !capacidad || !fecha_recarga_actual || !fecha_vencimiento) {
    return res.status(400).json({ error: 'Código, agente, capacidad, fecha de recarga y vencimiento son obligatorios' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { login: _u1, ip: _ip1, reason: _r1 } = extractActor(req);
    await client.query("SELECT set_config('app.current_user_login', $1, true)", [_u1]);
    await client.query("SELECT set_config('app.client_ip', $1, true)", [_ip1]);
    await client.query("SELECT set_config('app.change_reason', $1, true)", [_r1 || 'Alta de extintor ISO 9001:2026']);

    const provNombre = (proveedor_compra_nombre || 'Proveedor inicial').trim();
    const eqId = equipo_id ? Number(equipo_id) : null;

    const { rows } = await client.query(`
      INSERT INTO extintores (
        codigo, tipo_agente, capacidad, marca, serial_fabrica,
        fecha_compra, proveedor_compra_id, proveedor_compra_nombre,
        fecha_recarga_actual, fecha_vencimiento,
        equipo_id, ubicacion_alterna, observaciones
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      RETURNING *
    `, [
      codigo.trim().toUpperCase(), tipo_agente.trim(), capacidad.trim(),
      marca || null, serial_fabrica || null,
      fecha_compra || null, proveedor_compra_id || null, provNombre,
      fecha_recarga_actual, fecha_vencimiento,
      eqId, ubicacion_alterna || null, observaciones || null
    ]);

    const nuevo = rows[0];

    // 1. Primer registro en historial de recargas/compra
    await client.query(`
      INSERT INTO extintores_recargas (
        extintor_id, tipo_servicio, fecha_recarga, fecha_vencimiento,
        proveedor_id, proveedor_nombre, numero_certificado, costo, observaciones
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [
      nuevo.id,
      fecha_compra && fecha_compra === fecha_recarga_actual ? 'COMPRA_INICIAL' : 'RECARGA_INICIAL',
      fecha_recarga_actual,
      fecha_vencimiento,
      proveedor_compra_id || null,
      provNombre,
      numero_certificado || null,
      costo || null,
      observaciones || 'Registro inicial en sistema'
    ]);

    // 2. Primer registro en trazabilidad de asignación
    let destinoDesc = ubicacion_alterna || 'Sin asignar / Bodega';
    if (eqId) {
      const eqRes = await client.query(`SELECT tipo, placa FROM equipos WHERE id = $1`, [eqId]);
      if (eqRes.rows.length > 0) destinoDesc = `${eqRes.rows[0].tipo} ${eqRes.rows[0].placa}`;
    }

    await client.query(`
      INSERT INTO extintores_movimientos (
        extintor_id, equipo_anterior_desc, equipo_nuevo_id, equipo_nuevo_desc, motivo
      ) VALUES ($1, 'Ingreso al inventario', $2, $3, 'Asignación inicial')
    `, [nuevo.id, eqId, destinoDesc]);

    await client.query('COMMIT');
    res.status(201).json(nuevo);
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Ya existe un extintor con ese número de identificación' });
    }
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// Registrar nueva recarga o mantenimiento (actualiza fechas vigentes y guarda historial)
router.post('/:id/recargas', async (req, res) => {
  const { tipo_servicio, fecha_recarga, fecha_vencimiento, proveedor_id, proveedor_nombre, numero_certificado, costo, observaciones } = req.body;
  if (!fecha_recarga || !fecha_vencimiento || !proveedor_nombre) {
    return res.status(400).json({ error: 'Fecha de recarga, vencimiento y proveedor son obligatorios' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { login: _u2, ip: _ip2, reason: _r2 } = extractActor(req);
    await client.query("SELECT set_config('app.current_user_login', $1, true)", [_u2]);
    await client.query("SELECT set_config('app.client_ip', $1, true)", [_ip2]);
    await client.query("SELECT set_config('app.change_reason', $1, true)", [_r2 || observaciones || 'Recarga / mantenimiento extintor']);

    await client.query(`
      INSERT INTO extintores_recargas (
        extintor_id, tipo_servicio, fecha_recarga, fecha_vencimiento,
        proveedor_id, proveedor_nombre, numero_certificado, costo, observaciones
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    `, [
      req.params.id, tipo_servicio || 'RECARGA_ANUAL',
      fecha_recarga, fecha_vencimiento,
      proveedor_id || null, proveedor_nombre.trim(),
      numero_certificado || null, costo || null, observaciones || null
    ]);

    const { rows } = await client.query(`
      UPDATE extintores
      SET fecha_recarga_actual = $1,
          fecha_vencimiento = $2,
          estado = 'ACTIVO',
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING *
    `, [fecha_recarga, fecha_vencimiento, req.params.id]);

    await client.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// Reasignar equipo o ubicación con bitácora
router.post('/:id/reasignar', async (req, res) => {
  const { equipo_id, ubicacion_alterna, motivo } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { login: _u3, ip: _ip3, reason: _r3 } = extractActor(req);
    await client.query("SELECT set_config('app.current_user_login', $1, true)", [_u3]);
    await client.query("SELECT set_config('app.client_ip', $1, true)", [_ip3]);
    await client.query("SELECT set_config('app.change_reason', $1, true)", [_r3 || motivo || 'Reasignación operativa extintor']);

    const actualRes = await client.query(`
      SELECT ex.equipo_id, ex.ubicacion_alterna, e.tipo, e.placa
      FROM extintores ex
      LEFT JOIN equipos e ON ex.equipo_id = e.id
      WHERE ex.id = $1
    `, [req.params.id]);

    if (actualRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Extintor no encontrado' });
    }

    const ant = actualRes.rows[0];
    const antDesc = ant.equipo_id ? `${ant.tipo} ${ant.placa}` : (ant.ubicacion_alterna || 'Bodega / Sin asignar');

    const nuevoEqId = equipo_id ? Number(equipo_id) : null;
    let nuevoDesc = ubicacion_alterna || 'Bodega / Sin asignar';
    if (nuevoEqId) {
      const eqRes = await client.query(`SELECT tipo, placa FROM equipos WHERE id = $1`, [nuevoEqId]);
      if (eqRes.rows.length > 0) nuevoDesc = `${eqRes.rows[0].tipo} ${eqRes.rows[0].placa}`;
    }

    await client.query(`
      UPDATE extintores
      SET equipo_id = $1, ubicacion_alterna = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
    `, [nuevoEqId, nuevoEqId ? null : (ubicacion_alterna || null), req.params.id]);

    await client.query(`
      INSERT INTO extintores_movimientos (
        extintor_id, equipo_anterior_id, equipo_anterior_desc,
        equipo_nuevo_id, equipo_nuevo_desc, motivo
      ) VALUES ($1,$2,$3,$4,$5,$6)
    `, [req.params.id, ant.equipo_id, antDesc, nuevoEqId, nuevoDesc, motivo || 'Reasignación operativa']);

    await client.query('COMMIT');
    res.json({ ok: true, anterior: antDesc, nuevo: nuevoDesc });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// Eliminar extintor
router.delete('/:id', async (req, res) => {
  try {
    await queryWithIsoAudit(
      req,
      `DELETE FROM extintores WHERE id = $1`,
      [req.params.id],
      req.body?.motivo_cambio || req.headers['x-change-reason'] || 'Eliminación de extintor'
    );
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
