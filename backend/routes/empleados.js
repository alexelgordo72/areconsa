const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const pool = require('../utils/database');

router.use(authMiddleware);

router.get('/', async (req, res) => {
try {
const { rows } = await pool.query(`
  SELECT id, nombres, apellidos, cedula, cargo, email, telefono, created_at,
         TRIM(CONCAT(COALESCE(nombres, ''), ' ', COALESCE(apellidos, ''))) AS nombre_completo
  FROM empleados
  ORDER BY nombres ASC, apellidos ASC, id ASC
`);
res.json({ empleados: rows, data: rows });
} catch (error) {
console.error('Error GET /api/empleados:', error);
res.status(500).json({ error: error.message });
}
});

router.post('/', async (req, res) => {
try {
let { nombres, apellidos, cedula, cargo, email, telefono, nombre_completo } = req.body || {};
if ((!nombres || !String(nombres).trim()) && nombre_completo) {
  const partes = String(nombre_completo).trim().split(/\s+/);
  nombres = partes.shift() || '';
  apellidos = apellidos || partes.join(' ');
}
if (!nombres || !String(nombres).trim()) {
  return res.status(400).json({ error: 'El campo nombres es obligatorio' });
}
const { rows } = await pool.query(
  `INSERT INTO empleados (nombres, apellidos, cedula, cargo, email, telefono)
   VALUES ($1, $2, $3, $4, $5, $6)
   RETURNING id, nombres, apellidos, cedula, cargo, email, telefono, created_at,
             TRIM(CONCAT(COALESCE(nombres, ''), ' ', COALESCE(apellidos, ''))) AS nombre_completo`,
  [
    String(nombres).trim(),
    String(apellidos || '').trim(),
    cedula ? String(cedula).trim() : null,
    cargo ? String(cargo).trim() : null,
    email ? String(email).trim() : null,
    telefono ? String(telefono).trim() : null
  ]
);
res.status(201).json({ empleado: rows[0], data: rows[0] });
} catch (error) {
console.error('Error POST /api/empleados:', error);
res.status(500).json({ error: error.message });
}
});

router.put('/:id', async (req, res) => {
try {
const id = Number(req.params.id);
if (!Number.isInteger(id) || id <= 0) {
  return res.status(400).json({ error: 'ID de empleado inválido' });
}
const actualRes = await pool.query('SELECT * FROM empleados WHERE id = $1', [id]);
if (!actualRes.rows.length) {
  return res.status(404).json({ error: 'Empleado no encontrado' });
}
const act = actualRes.rows[0];
const b = req.body || {};
const nombres = b.nombres !== undefined ? String(b.nombres).trim() : act.nombres;
const apellidos = b.apellidos !== undefined ? String(b.apellidos).trim() : (act.apellidos || '');
const cedula = b.cedula !== undefined ? (b.cedula ? String(b.cedula).trim() : null) : act.cedula;
const cargo = b.cargo !== undefined ? (b.cargo ? String(b.cargo).trim() : null) : act.cargo;
const email = b.email !== undefined ? (b.email ? String(b.email).trim() : null) : act.email;
const telefono = b.telefono !== undefined ? (b.telefono ? String(b.telefono).trim() : null) : act.telefono;

if (!nombres) {
  return res.status(400).json({ error: 'El campo nombres es obligatorio' });
}

const { rows } = await pool.query(
  `UPDATE empleados
      SET nombres = $1, apellidos = $2, cedula = $3, cargo = $4, email = $5, telefono = $6
    WHERE id = $7
  RETURNING id, nombres, apellidos, cedula, cargo, email, telefono, created_at,
            TRIM(CONCAT(COALESCE(nombres, ''), ' ', COALESCE(apellidos, ''))) AS nombre_completo`,
  [nombres, apellidos, cedula, cargo, email, telefono, id]
);
res.json({ empleado: rows[0], data: rows[0] });
} catch (error) {
console.error('Error PUT /api/empleados/:id:', error);
res.status(500).json({ error: error.message });
}
});

router.delete('/:id', async (req, res) => {
try {
const id = Number(req.params.id);
if (!Number.isInteger(id) || id <= 0) {
  return res.status(400).json({ error: 'ID de empleado inválido' });
}
const delRes = await pool.query('DELETE FROM empleados WHERE id = $1 RETURNING id', [id]);
if (!delRes.rows.length) {
  return res.status(404).json({ error: 'Empleado no encontrado' });
}
res.json({ ok: true, id: delRes.rows[0].id });
} catch (error) {
console.error('Error DELETE /api/empleados/:id:', error);
res.status(500).json({ error: error.message });
}
});

module.exports = router;
