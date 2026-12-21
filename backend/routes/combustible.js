const express = require('express');
const router = express.Router();
const { authMiddleware, checkRole, ROLES } = require('../middleware/auth');
const pool = require('../utils/database');
const { logISO } = require('../utils/logger');

const FACTOR_LITROS_GALON = 3.785411784;
const round3 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 1000) / 1000;
const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

router.use(authMiddleware);

// ==================== CATÁLOGOS ====================

router.get('/tipos', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM tipos_combustible ORDER BY id');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/catalogos', async (req, res) => {
  try {
    const [equipos, maquinas, tipos, centros, empleados, talonarios] = await Promise.all([
      pool.query(`SELECT id, tipo, placa, modelo, horometro_actual FROM equipos ORDER BY tipo, placa`),
      pool.query(`SELECT id, nombre, tipo, horometro_actual FROM combustible_maquinas WHERE activo = true ORDER BY nombre`),
      pool.query(`SELECT id, nombre FROM tipos_combustible ORDER BY id`),
      pool.query(`SELECT id, nombre FROM centros_costo ORDER BY nombre`),
      pool.query(`SELECT id, nombres, apellidos, cargo FROM empleados ORDER BY nombres, apellidos`),
      pool.query(`SELECT * FROM combustible_talonarios WHERE estado = 'ACTIVO' ORDER BY id DESC`)
    ]);
    res.json({
      equipos: equipos.rows,
      maquinas: maquinas.rows,
      tipos: tipos.rows,
      centros_costo: centros.rows,
      empleados: empleados.rows,
      talonarios_activos: talonarios.rows
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/maquinas', async (req, res) => {
  const { nombre, tipo, horometro_actual } = req.body;
  if (!nombre || !nombre.trim()) return res.status(400).json({ error: 'El nombre de la máquina es obligatorio' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO combustible_maquinas (nombre, tipo, horometro_actual)
       VALUES ($1, $2, $3)
       ON CONFLICT (nombre) DO UPDATE SET activo = true
       RETURNING *`,
      [nombre.trim().toUpperCase(), tipo || 'MAQUINARIA', Number(horometro_actual) || 0]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== RESUMEN GENERAL Y KPIS ====================

router.get('/resumen', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM vista_resumen_combustible ORDER BY equipo_tipo, placa');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/kpis', async (req, res) => {
  const mes = req.query.mes || new Date().toISOString().slice(0, 7);
  try {
    const [kardex, edsMes, bidonMes, volqMes, pendSol, ultimoCont] = await Promise.all([
      pool.query(`SELECT COALESCE(SUM(galones_ingreso) - SUM(galones_salida), 0)::numeric(12,3) AS saldo FROM combustible_bidon_movimientos`),
      pool.query(`SELECT COALESCE(SUM(galones_ingreso), 0)::numeric(12,3) AS galones, COALESCE(SUM(valor_total), 0)::numeric(14,2) AS valor
                  FROM combustible_bidon_movimientos
                  WHERE tipo_movimiento = 'INGRESO_EDS' AND TO_CHAR(fecha, 'YYYY-MM') = $1`, [mes]),
      pool.query(`SELECT COALESCE(SUM(galones), 0)::numeric(12,3) AS galones, COALESCE(SUM(litros), 0)::numeric(12,2) AS litros
                  FROM combustible_bidon_despachos
                  WHERE TO_CHAR(fecha, 'YYYY-MM') = $1`, [mes]),
      pool.query(`SELECT COALESCE(SUM(galones), 0)::numeric(12,3) AS galones, COALESCE(SUM(valor_total), 0)::numeric(14,2) AS valor
                  FROM combustible_registros
                  WHERE TO_CHAR(fecha, 'YYYY-MM') = $1`, [mes]),
      pool.query(`SELECT COUNT(*)::int AS pendientes FROM combustible_solicitudes WHERE estado = 'PENDIENTE'`),
      pool.query(`SELECT dato_final FROM combustible_bidon_cuadres ORDER BY fecha DESC, id DESC LIMIT 1`)
    ]);
    res.json({
      mes,
      saldo_bidon_gal: Number(kardex.rows[0]?.saldo || 0),
      compras_eds_gal: Number(edsMes.rows[0]?.galones || 0),
      compras_eds_valor: Number(edsMes.rows[0]?.valor || 0),
      despachado_bidon_gal: Number(bidonMes.rows[0]?.galones || 0),
      despachado_bidon_litros: Number(bidonMes.rows[0]?.litros || 0),
      volquetas_gal: Number(volqMes.rows[0]?.galones || 0),
      volquetas_valor: Number(volqMes.rows[0]?.valor || 0),
      solicitudes_pendientes: Number(pendSol.rows[0]?.pendientes || 0),
      ultimo_contador_litros: Number(ultimoCont.rows[0]?.dato_final || 0)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== GO-FOR-005: CUADRE DIARIO BIDÓN (TINAS) ====================

router.get('/cuadres', async (req, res) => {
  const mes = req.query.mes || '';
  try {
    const where = mes ? `WHERE TO_CHAR(c.fecha, 'YYYY-MM') = $1` : '';
    const params = mes ? [mes] : [];
    const { rows: cuadres } = await pool.query(`
      SELECT c.*,
             COALESCE(SUM(d.litros), 0)::numeric(12,2) AS suma_litros_recibos,
             COALESCE(SUM(d.galones), 0)::numeric(12,3) AS suma_galones_recibos,
             (c.total_galones - COALESCE(SUM(d.galones), 0))::numeric(12,3) AS diferencia_galones,
             COUNT(d.id)::int AS cantidad_despachos
      FROM combustible_bidon_cuadres c
      LEFT JOIN combustible_bidon_despachos d ON d.cuadre_id = c.id
      ${where}
      GROUP BY c.id
      ORDER BY c.fecha DESC, c.id DESC
    `, params);

    const ids = cuadres.map(c => c.id);
    let despachosPorCuadre = {};
    if (ids.length > 0) {
      const { rows: desp } = await pool.query(
        `SELECT * FROM combustible_bidon_despachos WHERE cuadre_id = ANY($1::int[]) ORDER BY id ASC`,
        [ids]
      );
      for (const d of desp) {
        if (!despachosPorCuadre[d.cuadre_id]) despachosPorCuadre[d.cuadre_id] = [];
        despachosPorCuadre[d.cuadre_id].push(d);
      }
    }

    res.json(cuadres.map(c => ({ ...c, despachos: despachosPorCuadre[c.id] || [] })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/cuadres', async (req, res) => {
  const { fecha, responsable, equipo_bidon_id, dato_inicial, dato_final, observaciones, despachos } = req.body;
  if (!fecha || !responsable || dato_inicial === undefined || dato_final === undefined) {
    return res.status(400).json({ error: 'Fecha, responsable, dato inicial y dato final son obligatorios' });
  }
  const dIni = Number(dato_inicial);
  const dFin = Number(dato_final);
  if (Number.isNaN(dIni) || Number.isNaN(dFin) || dFin < dIni) {
    return res.status(400).json({ error: 'El dato final del contador debe ser mayor o igual al inicial' });
  }
  if (!Array.isArray(despachos) || despachos.length === 0) {
    return res.status(400).json({ error: 'Agrega al menos una máquina tanqueada en el cuadre del día' });
  }

  const totalLitros = round2(dFin - dIni);
  const totalGalones = round3(totalLitros / FACTOR_LITROS_GALON);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Validar recibos duplicados contra registros existentes
    const recibosNuevos = despachos.map(d => String(d.recibo_numero || '').trim()).filter(Boolean);
    if (recibosNuevos.length > 0) {
      const dup = await client.query(
        `SELECT recibo_numero FROM combustible_bidon_despachos WHERE recibo_numero = ANY($1::text[])`,
        [recibosNuevos]
      );
      if (dup.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          error: `El recibo #${dup.rows[0].recibo_numero} ya está registrado en otro tanqueo`
        });
      }
    }

    const { rows: cRows } = await client.query(`
      INSERT INTO combustible_bidon_cuadres
        (fecha, responsable, equipo_bidon_id, dato_inicial, dato_final, total_litros, total_galones, observaciones, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [fecha, responsable.trim(), equipo_bidon_id || null, dIni, dFin, totalLitros, totalGalones, observaciones || null, req.user?.id || null]);

    const cuadre = cRows[0];
    let sumaGalonesRecibos = 0;

    for (const item of despachos) {
      const litros = Number(item.litros);
      if (!item.equipo_nombre || Number.isNaN(litros) || litros <= 0) {
        throw new Error('Cada despacho requiere máquina y litros válidos mayores a 0');
      }
      const galones = round3(litros / FACTOR_LITROS_GALON);
      sumaGalonesRecibos = round3(sumaGalonesRecibos + galones);

      await client.query(`
        INSERT INTO combustible_bidon_despachos
          (cuadre_id, fecha, equipo_id, equipo_nombre, operario, recibo_numero, litros, galones, horometro_inicial, horometro_final, novedades)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `, [
        cuadre.id,
        fecha,
        item.equipo_id || null,
        item.equipo_nombre.trim(),
        item.operario ? item.operario.trim() : null,
        String(item.recibo_numero || '').trim(),
        litros,
        galones,
        item.horometro_inicial !== '' && item.horometro_inicial !== undefined && item.horometro_inicial !== null ? Number(item.horometro_inicial) : null,
        item.horometro_final !== '' && item.horometro_final !== undefined && item.horometro_final !== null ? Number(item.horometro_final) : null,
        item.novedades || null
      ]);

      // Actualizar horómetro de máquina si aplica
      if (item.horometro_final && Number(item.horometro_final) > 0) {
        if (item.equipo_id) {
          await client.query(
            `UPDATE equipos SET horometro_actual = GREATEST(COALESCE(horometro_actual, 0), $1) WHERE id = $2`,
            [Number(item.horometro_final), item.equipo_id]
          );
        } else {
          await client.query(
            `UPDATE combustible_maquinas SET horometro_actual = GREATEST(COALESCE(horometro_actual, 0), $1) WHERE nombre = $2`,
            [Number(item.horometro_final), item.equipo_nombre.trim()]
          );
        }
      }
    }

    // Sincronizar automáticamente salida en Kardex del Bidón (GO-FOR-004)
    const resumenRecibos = recibosNuevos.length > 0 ? `Recibos #${recibosNuevos.join(', ')}` : 'TANQUEO MAQUINAS';
    await client.query(`
      INSERT INTO combustible_bidon_movimientos
        (fecha, tipo_movimiento, responsable, eds_o_destino, placa_registrada, recibo_consecutivo, producto, galones_ingreso, galones_salida, cuadre_id, observaciones, created_by)
      VALUES ($1, 'DESPACHO_MAQUINAS', $2, 'MAQ 1 (TANQUEO MAQUINAS)', 'MAQ 1', $3, 'DIESEL', 0, $4, $5, $6, $7)
    `, [fecha, responsable.trim(), resumenRecibos.slice(0, 60), sumaGalonesRecibos, cuadre.id, `Cuadre contador ${dIni}-${dFin} (${totalGalones} gal)`, req.user?.id || null]);

    await client.query('COMMIT');
    await logISO(req.user?.id, 'CREAR_CUADRE_BIDON', 'combustible_bidon_cuadres', cuadre.id);
    res.status(201).json({ ...cuadre, suma_galones_recibos: sumaGalonesRecibos });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

router.delete('/cuadres/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
  try {
    const { rowCount } = await pool.query(`DELETE FROM combustible_bidon_cuadres WHERE id = $1`, [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Cuadre no encontrado' });
    await logISO(req.user?.id, 'ELIMINAR_CUADRE_BIDON', 'combustible_bidon_cuadres', req.params.id);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== GO-FOR-004: KARDEX BIDÓN Y RELACIÓN EDS ====================

router.get('/kardex-bidon', async (req, res) => {
  const mes = req.query.mes || '';
  try {
    const { rows } = await pool.query(`
      SELECT * FROM combustible_bidon_movimientos
      ORDER BY fecha ASC, id ASC
    `);

    let saldo = 0;
    const conSaldo = rows.map(r => {
      const saldoAnterior = round3(saldo);
      const ing = Number(r.galones_ingreso || 0);
      const sal = Number(r.galones_salida || 0);
      saldo = round3(saldoAnterior + ing - sal);
      return {
        ...r,
        galones_restantes_anterior: saldoAnterior,
        galones_restantes_tanque: saldo
      };
    });

    const filtrados = mes
      ? conSaldo.filter(r => String(r.fecha).slice(0, 7) === mes || new Date(r.fecha).toISOString().slice(0, 7) === mes)
      : conSaldo;

    res.json({
      saldo_actual: saldo,
      movimientos: filtrados.reverse(),
      relacion_eds: filtrados.filter(r => r.tipo_movimiento === 'INGRESO_EDS')
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/kardex-bidon', async (req, res) => {
  const { fecha, tipo_movimiento, responsable, eds_o_destino, placa_registrada, recibo_consecutivo, producto, galones, precio_unitario, observaciones } = req.body;
  const tipo = tipo_movimiento || 'INGRESO_EDS';
  const gal = Number(galones || 0);
  const precio = Number(precio_unitario || 0);

  if (!fecha || Number.isNaN(gal) || gal < 0) {
    return res.status(400).json({ error: 'Fecha y cantidad de galones válida son obligatorios' });
  }

  const galIngreso = (tipo === 'INGRESO_EDS' || tipo === 'SALDO_INICIAL') ? round3(gal) : 0;
  const galSalida = tipo === 'DESPACHO_MAQUINAS' ? round3(gal) : 0;
  const valorTotal = round2(gal * precio);

  try {
    const { rows } = await pool.query(`
      INSERT INTO combustible_bidon_movimientos
        (fecha, tipo_movimiento, responsable, eds_o_destino, placa_registrada, recibo_consecutivo, producto, galones_ingreso, galones_salida, precio_unitario, valor_total, observaciones, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `, [
      fecha,
      tipo,
      responsable ? responsable.trim() : null,
      eds_o_destino || (tipo === 'INGRESO_EDS' ? 'ESTACION DE SERVICIO PRIMAX GLOBO LLANTAS' : 'MAQ 1'),
      placa_registrada || 'GESTIONDER',
      recibo_consecutivo ? String(recibo_consecutivo).trim() : null,
      producto || 'DIESEL',
      galIngreso,
      galSalida,
      precio,
      valorTotal,
      observaciones || null,
      req.user?.id || null
    ]);
    await logISO(req.user?.id, 'MOVIMIENTO_KARDEX_BIDON', 'combustible_bidon_movimientos', rows[0].id);
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/kardex-bidon/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
  try {
    const { rowCount } = await pool.query(`DELETE FROM combustible_bidon_movimientos WHERE id = $1`, [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Movimiento no encontrado' });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== GO-FOR-001: SOLICITUDES ====================

router.get('/solicitudes', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT s.*, e.tipo AS equipo_tipo, e.placa AS equipo_placa
      FROM combustible_solicitudes s
      LEFT JOIN equipos e ON s.equipo_id = e.id
      ORDER BY (s.estado = 'PENDIENTE') DESC, s.fecha_solicitud DESC, s.id DESC
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/solicitudes', async (req, res) => {
  const { fecha_solicitud, operario, equipo_id, equipo_nombre, sitio_abastecimiento, observaciones } = req.body;
  if (!fecha_solicitud || !operario || !equipo_nombre) {
    return res.status(400).json({ error: 'Fecha de solicitud, operario y equipo son obligatorios' });
  }
  try {
    const { rows } = await pool.query(`
      INSERT INTO combustible_solicitudes
        (fecha_solicitud, operario, equipo_id, equipo_nombre, sitio_abastecimiento, observaciones, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [fecha_solicitud, operario.trim(), equipo_id || null, equipo_nombre.trim(), sitio_abastecimiento || null, observaciones || null, req.user?.id || null]);
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch('/solicitudes/:id', async (req, res) => {
  const { abastecido, fecha_entrega, recibo_talonario, litros_suministrados, responsable_abastecimiento, observaciones } = req.body;
  const litros = litros_suministrados !== undefined && litros_suministrados !== null && litros_suministrados !== ''
    ? Number(litros_suministrados)
    : null;
  const galones = litros !== null ? round3(litros / FACTOR_LITROS_GALON) : null;
  const estado = abastecido === true ? 'ABASTECIDO' : abastecido === false ? 'NO_ABASTECIDO' : 'PENDIENTE';

  try {
    const { rows } = await pool.query(`
      UPDATE combustible_solicitudes
      SET abastecido = COALESCE($1, abastecido),
          estado = $2,
          fecha_entrega = COALESCE($3, fecha_entrega),
          recibo_talonario = COALESCE($4, recibo_talonario),
          litros_suministrados = COALESCE($5, litros_suministrados),
          galones_equivalentes = COALESCE($6, galones_equivalentes),
          responsable_abastecimiento = COALESCE($7, responsable_abastecimiento),
          observaciones = COALESCE($8, observaciones)
      WHERE id = $9
      RETURNING *
    `, [abastecido, estado, fecha_entrega || null, recibo_talonario || null, litros, galones, responsable_abastecimiento || null, observaciones || null, req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Solicitud no encontrada' });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/solicitudes/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
  try {
    await pool.query(`DELETE FROM combustible_solicitudes WHERE id = $1`, [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== GO-FOR-002: CONTROL DE TALONARIOS ====================

router.get('/talonarios', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT t.*,
        (SELECT COUNT(*)::int FROM combustible_bidon_despachos d
         WHERE d.recibo_numero ~ '^[0-9]+$'
           AND d.recibo_numero::int BETWEEN t.consecutivo_inicial AND t.consecutivo_final) AS recibos_usados
      FROM combustible_talonarios t
      ORDER BY t.id DESC
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/talonarios', async (req, res) => {
  const { consecutivo_inicial, consecutivo_final, operario_responsable, fecha_entrega, observacion } = req.body;
  const ini = Number(consecutivo_inicial);
  const fin = Number(consecutivo_final);
  if (!operario_responsable || !fecha_entrega || Number.isNaN(ini) || Number.isNaN(fin) || fin < ini) {
    return res.status(400).json({ error: 'Verifica consecutivos, operario responsable y fecha de entrega' });
  }
  try {
    const { rows } = await pool.query(`
      INSERT INTO combustible_talonarios
        (consecutivo_inicial, consecutivo_final, operario_responsable, fecha_entrega, observacion, created_by)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [ini, fin, operario_responsable.trim(), fecha_entrega, observacion || null, req.user?.id || null]);
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch('/talonarios/:id', async (req, res) => {
  const { estado, observacion } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE combustible_talonarios SET estado = COALESCE($1, estado), observacion = COALESCE($2, observacion) WHERE id = $3 RETURNING *`,
      [estado || null, observacion !== undefined ? observacion : null, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Talonario no encontrado' });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/talonarios/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
  try {
    await pool.query(`DELETE FROM combustible_talonarios WHERE id = $1`, [req.params.id]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== VOLQUETAS / VEHÍCULOS EDS (combustible_registros) ====================

router.get('/registros', async (req, res) => {
  const { mes, equipo_id } = req.query;
  try {
    const conds = [];
    const params = [];
    if (mes) {
      params.push(mes);
      conds.push(`TO_CHAR(cr.fecha, 'YYYY-MM') = $${params.length}`);
    }
    if (equipo_id) {
      params.push(Number(equipo_id));
      conds.push(`cr.equipo_id = $${params.length}`);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const { rows } = await pool.query(`
      SELECT cr.*, e.tipo AS equipo_tipo, e.placa, e.modelo,
             tc.nombre AS tipo_combustible_nombre, cc.nombre AS centro_costo_nombre
      FROM combustible_registros cr
      JOIN equipos e ON cr.equipo_id = e.id
      LEFT JOIN tipos_combustible tc ON cr.tipo_combustible_id = tc.id
      LEFT JOIN centros_costo cc ON cr.centro_costo_id = cc.id
      ${where}
      ORDER BY cr.fecha DESC, cr.id DESC
    `, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/equipo/:equipoId', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT cr.*, tc.nombre AS tipo_combustible_nombre, cc.nombre AS centro_costo_nombre
      FROM combustible_registros cr
      LEFT JOIN tipos_combustible tc ON cr.tipo_combustible_id = tc.id
      LEFT JOIN centros_costo cc ON cr.centro_costo_id = cc.id
      WHERE cr.equipo_id = $1
      ORDER BY cr.fecha DESC, cr.id DESC
    `, [req.params.equipoId]);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  const {
    equipo_id, fecha, galones, litros, tipo_combustible_id, valor_galon,
    kilometraje_inicial, kilometraje, horometro_inicial, horometro_final,
    conductor, eds_nombre, recibo_numero, centro_costo_id, tanque_lleno, observaciones
  } = req.body;

  const galCalc = galones ? round3(galones) : (litros ? round3(Number(litros) / FACTOR_LITROS_GALON) : 0);
  if (!equipo_id || !fecha || !galCalc || galCalc <= 0 || !tipo_combustible_id || !valor_galon || Number(valor_galon) <= 0) {
    return res.status(400).json({ error: 'Equipo, fecha, galones/litros, tipo de combustible y valor por galón son obligatorios' });
  }

  try {
    const { rows } = await pool.query(`
      INSERT INTO combustible_registros
        (equipo_id, fecha, galones, litros, tipo_combustible_id, valor_galon,
         kilometraje_inicial, kilometraje, horometro_inicial, horometro_final,
         conductor, eds_nombre, recibo_numero, centro_costo_id, tanque_lleno, observaciones, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
      RETURNING *
    `, [
      equipo_id, fecha, galCalc, litros ? Number(litros) : null, tipo_combustible_id, Number(valor_galon),
      kilometraje_inicial ? Number(kilometraje_inicial) : null,
      kilometraje ? Number(kilometraje) : null,
      horometro_inicial ? Number(horometro_inicial) : null,
      horometro_final ? Number(horometro_final) : null,
      conductor || null, eds_nombre || null, recibo_numero || null,
      centro_costo_id || null, tanque_lleno !== false, observaciones || null, req.user?.id || null
    ]);
    await logISO(req.user?.id, 'CREAR_REGISTRO_COMBUSTIBLE', 'combustible_registros', rows[0].id);
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', checkRole([ROLES.SUPERUSUARIO, ROLES.ADMINISTRADOR]), async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM combustible_registros WHERE id = $1', [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Registro no encontrado' });
    await logISO(req.user?.id, 'ELIMINAR_REGISTRO_COMBUSTIBLE', 'combustible_registros', req.params.id);
    res.json({ message: 'Registro eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== GO-FOR-003: CONSUMO MENSUAL Y RENDIMIENTO ====================


router.get('/responsables', async (req, res) => {
  try {
    const q = await pool.query("SELECT id, etiqueta_display, nombre_responsable, placa_vehiculo, tipo_recurso FROM combustible_responsables WHERE activo = TRUE ORDER BY etiqueta_display ASC");
    res.json({ ok: true, responsables: q.rows, data: q.rows });
  } catch (err) {
    console.error("GET /api/combustible/responsables:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/consumo-mensual', async (req, res) => {
  const mes = req.query.mes || new Date().toISOString().slice(0, 7);
  const equipo = req.query.equipo || '';
  try {
    const [despachos, volquetas] = await Promise.all([
      pool.query(`
        SELECT 'MAQUINA_BIDON' AS origen, d.fecha, d.equipo_nombre AS equipo, d.operario AS conductor,
               d.horometro_inicial AS medidor_inicial, d.horometro_final AS medidor_final,
               CASE WHEN d.horometro_final IS NOT NULL AND d.horometro_inicial IS NOT NULL
                    THEN (d.horometro_final - d.horometro_inicial)::numeric(10,2) ELSE NULL END AS trabajo_realizado,
               'Horas' AS unidad_trabajo,
               d.galones,
               CASE WHEN d.horometro_final IS NOT NULL AND d.horometro_inicial IS NOT NULL AND (d.horometro_final - d.horometro_inicial) > 0
                    THEN ROUND((d.galones / (d.horometro_final - d.horometro_inicial))::numeric, 3) ELSE NULL END AS rendimiento,
               'gal/h' AS unidad_rendimiento,
               d.novedades, d.recibo_numero
        FROM combustible_bidon_despachos d
        WHERE TO_CHAR(d.fecha, 'YYYY-MM') = $1
        ORDER BY d.fecha DESC, d.id DESC
      `, [mes]),
      pool.query(`
        SELECT 'VOLQUETA_EDS' AS origen, cr.fecha, CONCAT(e.tipo, ' ', e.placa) AS equipo, cr.conductor,
               cr.kilometraje_inicial AS medidor_inicial, cr.kilometraje AS medidor_final,
               CASE WHEN cr.kilometraje IS NOT NULL AND cr.kilometraje_inicial IS NOT NULL
                    THEN (cr.kilometraje - cr.kilometraje_inicial)::numeric(10,2) ELSE NULL END AS trabajo_realizado,
               'Km' AS unidad_trabajo,
               cr.galones,
               CASE WHEN cr.kilometraje IS NOT NULL AND cr.kilometraje_inicial IS NOT NULL AND cr.galones > 0 AND (cr.kilometraje - cr.kilometraje_inicial) > 0
                    THEN ROUND(((cr.kilometraje - cr.kilometraje_inicial) / cr.galones)::numeric, 2) ELSE NULL END AS rendimiento,
               'km/gal'::text AS unidad_rendimiento,
               NULL::numeric,
               CASE WHEN NULL::numeric IS NOT NULL AND NULL::numeric > 0 AND cr.kilometraje IS NOT NULL AND cr.kilometraje_inicial IS NOT NULL
                    THEN ROUND(((cr.kilometraje - cr.kilometraje_inicial) / NULL::numeric)::numeric, 3) ELSE NULL END AS combustible_esperado,
               CASE WHEN NULL::numeric IS NOT NULL AND NULL::numeric > 0 AND cr.kilometraje IS NOT NULL AND cr.kilometraje_inicial IS NOT NULL
                    THEN ROUND((cr.galones - ((cr.kilometraje - cr.kilometraje_inicial) / NULL::numeric))::numeric, 3) ELSE NULL END AS diferencia_galones,
               cr.observaciones AS novedades, cr.recibo_numero
        FROM combustible_registros cr
        JOIN equipos e ON cr.equipo_id = e.id
        WHERE TO_CHAR(cr.fecha, 'YYYY-MM') = $1
        ORDER BY cr.fecha DESC, cr.id DESC
      `, [mes])
    ]);

    let todos = [...despachos.rows, ...volquetas.rows];
    if (equipo) {
      const q = equipo.toLowerCase();
      todos = todos.filter(r => String(r.equipo || '').toLowerCase().includes(q));
    }
    todos.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    res.json(todos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== EXPORTACIÓN EXCEL MULTI-HOJA (GO-FOR-001 a 005) ====================

router.get('/reporte/excel', async (req, res) => {
  const ExcelJS = require('exceljs');
  const mes = req.query.mes || new Date().toISOString().slice(0, 7);

  try {
    const workbook = new ExcelJS.Workbook();

    // Hoja 1: GO-FOR-005 Cuadres y Despachos Bidón
    const ws5 = workbook.addWorksheet('GO-FOR-005 Tanqueo Bidon');
    ws5.columns = [
      { header: 'Fecha', key: 'fecha', width: 13 },
      { header: 'Responsable Bidón', key: 'responsable', width: 24 },
      { header: 'Contador Inicial (L)', key: 'dato_inicial', width: 18 },
      { header: 'Contador Final (L)', key: 'dato_final', width: 18 },
      { header: 'Total Contador (Gal)', key: 'total_galones', width: 18 },
      { header: 'Máquina', key: 'equipo_nombre', width: 28 },
      { header: 'Operario', key: 'operario', width: 20 },
      { header: 'Recibo #', key: 'recibo_numero', width: 12 },
      { header: 'Litros Tanqueados', key: 'litros', width: 16 },
      { header: 'Galones (/3.785411784)', key: 'galones', width: 20 },
      { header: 'Horómetro Ini', key: 'horometro_inicial', width: 14 },
      { header: 'Horómetro Fin', key: 'horometro_final', width: 14 }
    ];
    const q5 = await pool.query(`
      SELECT c.fecha, c.responsable, c.dato_inicial, c.dato_final, c.total_galones,
             d.equipo_nombre, d.operario, d.recibo_numero, d.litros, d.galones, d.horometro_inicial, d.horometro_final
      FROM combustible_bidon_cuadres c
      JOIN combustible_bidon_despachos d ON d.cuadre_id = c.id
      WHERE TO_CHAR(c.fecha, 'YYYY-MM') = $1
      ORDER BY c.fecha ASC, d.id ASC
    `, [mes]);
    q5.rows.forEach(r => ws5.addRow(r));

    // Hoja 2: GO-FOR-004 Kardex Bidón y Relación EDS
    const ws4 = workbook.addWorksheet('GO-FOR-004 Kardex Bidon');
    ws4.columns = [
      { header: 'Saldo Anterior (Gal)', key: 'saldo_ant', width: 18 },
      { header: 'Fecha', key: 'fecha', width: 13 },
      { header: 'Tipo', key: 'tipo_movimiento', width: 20 },
      { header: 'Nombre', key: 'responsable', width: 20 },
      { header: 'EDS / Destino', key: 'eds_o_destino', width: 32 },
      { header: '# Recibo / Factura', key: 'recibo_consecutivo', width: 18 },
      { header: 'Galones Ingreso EDS', key: 'galones_ingreso', width: 18 },
      { header: 'Galones Salida Máquinas', key: 'galones_salida', width: 20 },
      { header: 'Saldo Restante (Gal)', key: 'saldo_fin', width: 18 },
      { header: 'Precio Unitario', key: 'precio_unitario', width: 15 },
      { header: 'Valor Total', key: 'valor_total', width: 15 }
    ];
    const q4 = await pool.query(`SELECT * FROM combustible_bidon_movimientos ORDER BY fecha ASC, id ASC`);
    let s = 0;
    for (const r of q4.rows) {
      const ant = round3(s);
      s = round3(ant + Number(r.galones_ingreso || 0) - Number(r.galones_salida || 0));
      if (new Date(r.fecha).toISOString().slice(0, 7) === mes) {
        ws4.addRow({ ...r, saldo_ant: ant, saldo_fin: s });
      }
    }

    // Hoja 3: Volquetas / Vehículos EDS
    const wsV = workbook.addWorksheet('Volquetas y Vehiculos EDS');
    wsV.columns = [
      { header: 'Fecha', key: 'fecha', width: 13 },
      { header: 'Equipo', key: 'equipo', width: 22 },
      { header: 'Conductor', key: 'conductor', width: 22 },
      { header: 'EDS', key: 'eds_nombre', width: 28 },
      { header: '# Recibo', key: 'recibo_numero', width: 14 },
      { header: 'Combustible', key: 'tipo_combustible', width: 15 },
      { header: 'Galones', key: 'galones', width: 12 },
      { header: 'Valor/Galón', key: 'valor_galon', width: 14 },
      { header: 'Total', key: 'valor_total', width: 15 },
      { header: 'Km Inicial', key: 'kilometraje_inicial', width: 12 },
      { header: 'Km Final', key: 'kilometraje', width: 12 },
      { header: 'Centro Costo', key: 'centro_costo', width: 20 }
    ];
    const qV = await pool.query(`
      SELECT cr.fecha, CONCAT(e.tipo, ' ', e.placa) AS equipo, cr.conductor, cr.eds_nombre,
             cr.recibo_numero, tc.nombre AS tipo_combustible, cr.galones, cr.valor_galon, cr.valor_total,
             cr.kilometraje_inicial, cr.kilometraje, cc.nombre AS centro_costo
      FROM combustible_registros cr
      JOIN equipos e ON cr.equipo_id = e.id
      LEFT JOIN tipos_combustible tc ON cr.tipo_combustible_id = tc.id
      LEFT JOIN centros_costo cc ON cr.centro_costo_id = cc.id
      WHERE TO_CHAR(cr.fecha, 'YYYY-MM') = $1
      ORDER BY cr.fecha ASC
    `, [mes]);
    qV.rows.forEach(r => wsV.addRow(r));

    // Hoja 4: GO-FOR-001 Solicitudes y GO-FOR-002 Talonarios
    const ws1 = workbook.addWorksheet('GO-FOR-001 Solicitudes');
    ws1.columns = [
      { header: 'Fecha Solicitud', key: 'fecha_solicitud', width: 15 },
      { header: 'Operario', key: 'operario', width: 22 },
      { header: 'Equipo / Vehículo', key: 'equipo_nombre', width: 24 },
      { header: 'Sitio', key: 'sitio_abastecimiento', width: 20 },
      { header: 'Estado', key: 'estado', width: 15 },
      { header: 'Fecha Entrega', key: 'fecha_entrega', width: 14 },
      { header: 'No. Talonario', key: 'recibo_talonario', width: 14 },
      { header: 'Litros', key: 'litros_suministrados', width: 12 },
      { header: 'Galones', key: 'galones_equivalentes', width: 12 }
    ];
    const q1 = await pool.query(`SELECT * FROM combustible_solicitudes ORDER BY fecha_solicitud DESC`);
    q1.rows.forEach(r => ws1.addRow(r));

    const ws2 = workbook.addWorksheet('GO-FOR-002 Talonarios');
    ws2.columns = [
      { header: 'Consecutivo Inicial', key: 'consecutivo_inicial', width: 18 },
      { header: 'Consecutivo Final', key: 'consecutivo_final', width: 18 },
      { header: 'Operario', key: 'operario_responsable', width: 24 },
      { header: 'Fecha Entrega', key: 'fecha_entrega', width: 15 },
      { header: 'Estado', key: 'estado', width: 14 },
      { header: 'Observación', key: 'observacion', width: 30 }
    ];
    const q2 = await pool.query(`SELECT * FROM combustible_talonarios ORDER BY id DESC`);
    q2.rows.forEach(r => ws2.addRow(r));

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=control_combustible_${mes}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
