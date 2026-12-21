const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const PDFDocument = require('pdfkit');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const multer = require('multer');
const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'areconsadb',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
});

const JWT_SECRET = process.env.JWT_SECRET || 'areconsa_super_secret_key_2025_Gonda0216';
const PDF_DIR = path.join(__dirname, '..', 'uploads', 'gestion_humana', 'pdfs');
const SOPORTE_DIR = path.join(__dirname, '..', 'uploads', 'gestion_humana', 'soportes');
const ASSETS_DIR = path.join(__dirname, '..', 'assets');
const PUBLIC_API_BASE = process.env.PUBLIC_API_BASE || 'https://api.areconsa.com.co';

fs.mkdirSync(PDF_DIR, { recursive: true });
fs.mkdirSync(SOPORTE_DIR, { recursive: true });

const uploadSoporte = multer({
    dest: SOPORTE_DIR,
    limits: { fileSize: 10 * 1024 * 1024 }
});

// Middleware para identificar usuario y su empleado_id desde el token JWT
async function attachUser(req, res, next) {
    try {
        const auth = req.headers.authorization || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
        if (!token) {
            req.ghUser = null;
            return next();
        }
        const decoded = jwt.verify(token, JWT_SECRET);
        const uRes = await pool.query(
            'SELECT id, email, perfil, empleado_id, nombres, apellidos FROM usuarios WHERE id = $1',
            [decoded.id]
        );
        req.ghUser = uRes.rows[0] || decoded;
        next();
    } catch (_) {
        req.ghUser = null;
        next();
    }
}

function esOperario(req) {
    return req.ghUser && String(req.ghUser.perfil || '').toUpperCase() === 'OPERARIO';
}

function sumarDiasHabiles(fechaBase, diasHabiles) {
    const fecha = new Date(fechaBase);
    let sumados = 0;
    while (sumados < diasHabiles) {
        fecha.setDate(fecha.getDate() + 1);
        const dia = fecha.getDay();
        if (dia !== 0 && dia !== 6) sumados++;
    }
    return fecha.toISOString().slice(0, 10);
}

function normalizarTelefonoCO(tel) {
    if (!tel) return null;
    const limpio = String(tel).replace(/\D/g, '');
    if (!limpio) return null;
    if (limpio.startsWith('57') && limpio.length >= 12) return `+${limpio}`;
    if (limpio.length === 10) return `+57${limpio}`;
    return `+${limpio}`;
}

async function enviarCorreoNotificacion(destinatario, asunto, html) {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.log(`[GH-MAIL] SMTP no configurado en .env. Pendiente envío a ${destinatario}: ${asunto}`);
        return false;
    }
    try {
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: Number(process.env.SMTP_PORT) === 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });
        await transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: destinatario,
            subject: asunto,
            html
        });
        return true;
    } catch (err) {
        console.error('[GH-MAIL] Error enviando correo:', err.message);
        return false;
    }
}

function generarPdfCertificacion(solicitud, empleado) {
    return new Promise((resolve, reject) => {
        const filename = `certificado_${solicitud.id}_${Date.now()}.pdf`;
        const filepath = path.join(PDF_DIR, filename);
        const doc = new PDFDocument({ size: 'LETTER', margins: { top: 45, bottom: 30, left: 60, right: 60 } });
        const stream = fs.createWriteStream(filepath);

        doc.pipe(stream);

        const logoPaths = [
            path.join(ASSETS_DIR, 'logo_areconsa.png'),
            '/home/areconsa/areconsa-system/frontend/areconsa/logo.png'
        ];
        const logoFile = logoPaths.find(p => fs.existsSync(p));
        if (logoFile) {
            try { doc.image(logoFile, 255, 35, { width: 100 }); } catch (_) {}
            doc.moveDown(5);
        } else {
            doc.fontSize(16).font('Helvetica-Bold').fillColor('#0b2c59')
               .text('ARECONSA - ARRENDAMIENTO DE EQUIPOS Y CONSTRUCCIONES S.A.S.', { align: 'center' });
            doc.moveDown(2);
        }

        const fechaHoy = new Date().toLocaleDateString('es-CO', {
            year: 'numeric', month: 'long', day: 'numeric'
        });

        doc.fontSize(10).font('Helvetica').fillColor('#111827')
           .text(`Yumbo - Valle, ${fechaHoy}`, { align: 'right' });
        doc.moveDown(1.5);

        const titulo = solicitud.tipo_tramite === 'REFERENCIA_LABORAL'
            ? 'REFERENCIA LABORAL'
            : 'CERTIFICACIÓN LABORAL';

        doc.fontSize(13).font('Helvetica-Bold').fillColor('#0b2c59')
           .text(titulo, { align: 'center' });
        doc.moveDown(1.2);

        doc.fontSize(11).font('Helvetica-Bold').fillColor('#111827')
           .text((solicitud.dirigido_a || 'A QUIEN INTERESE').toUpperCase(), { align: 'left' });
        doc.moveDown(1.2);

        const nombreCompleto = `${empleado.nombres} ${empleado.apellidos}`.toUpperCase();
        let cuerpo = `ARRENDAMIENTO DE EQUIPOS Y CONSTRUCCIONES S.A.S. (ARECONSA), certifica que ${nombreCompleto}, identificado(a) con cédula de ciudadanía No. ${empleado.cedula}, labora en nuestra compañía desempeñando el cargo de ${empleado.cargo || 'Colaborador(a)'}`;

        if (solicitud.fecha_ingreso) cuerpo += `, vinculado(a) desde el ${solicitud.fecha_ingreso}`;
        if (solicitud.tipo_contrato) cuerpo += `, mediante contrato ${solicitud.tipo_contrato}`;
        if (solicitud.incluir_salario && solicitud.salario) cuerpo += `, devengando una asignación mensual de ${solicitud.salario}`;
        cuerpo += '.';

        doc.fontSize(11).font('Helvetica').fillColor('#111827')
           .text(cuerpo, { align: 'justify', lineGap: 4 });
        doc.moveDown(1);

        doc.text(
            `La presente certificación se expide a solicitud del interesado(a) para el siguiente motivo y finalidad: ${solicitud.motivo} - ${solicitud.finalidad}.`,
            { align: 'justify', lineGap: 4 }
        );
        doc.moveDown(1);

        doc.fontSize(9.5).fillColor('#374151').text(
            'Esta certificación contiene únicamente información laboral verificable y pertinente para la finalidad solicitada, sin que pueda interpretarse como garantía, aval, respaldo financiero o compromiso de la empresa frente a obligaciones que el colaborador adquiera con terceros.',
            { align: 'justify', lineGap: 3 }
        );
        doc.moveDown(2.5);

        doc.fontSize(11).fillColor('#111827').text('Atentamente,');
        doc.moveDown(1);

        const firmaFile = path.join(ASSETS_DIR, 'firma_eduard.png');
        if (fs.existsSync(firmaFile)) {
            try { doc.image(firmaFile, doc.x, doc.y, { width: 150 }); } catch (_) {}
            doc.moveDown(4.5);
        } else {
            doc.moveDown(2.5);
            doc.text('________________________________________');
        }

        doc.font('Helvetica-Bold').text('Eduard Mosquera Vallejo');
        doc.font('Helvetica-Bold').fontSize(10).text('REPRESENTANTE LEGAL');
        doc.font('Helvetica').fontSize(9).fillColor('#4b5563')
           .text('Arrendamiento de Equipos y Construcciones S.A.S.');

        doc.fontSize(8.5).fillColor('#1e40af')
           .text('Dirección: Carrera 2 # 12-40 B/ Bolívar - Teléfono: 695 40 02 - Correo: areconsa.sst@hotmail.com - Yumbo, Valle', 60, 730, {
               align: 'center',
               width: 492,
               lineBreak: false
           });

        doc.end();
        stream.on('finish', () => resolve({ filename, filepath }));
        stream.on('error', reject);
    });
}

// Descargar PDF generado (público por ID para que Twilio pueda adjuntarlo como mediaUrl)
router.get('/tramites/:id/pdf', async (req, res) => {
    try {
        const result = await pool.query('SELECT pdf_filename FROM gh_solicitudes_tramites WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0 || !result.rows[0].pdf_filename) {
            return res.status(404).json({ error: 'PDF no disponible.' });
        }
        const filepath = path.join(PDF_DIR, result.rows[0].pdf_filename);
        if (!fs.existsSync(filepath)) return res.status(404).json({ error: 'Archivo PDF no encontrado en disco.' });
        res.setHeader('Content-Type', 'application/pdf');
        res.sendFile(filepath);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Aplicar identificación de usuario al resto de rutas
router.use(attachUser);

// ==================== RESUMEN Y ALERTAS ====================
router.get('/resumen', async (req, res) => {
    try {
        if (esOperario(req) && req.ghUser.empleado_id) {
            const empId = req.ghUser.empleado_id;
            const [tramites, permisos] = await Promise.all([
                pool.query(`SELECT estado, COUNT(*)::int AS total FROM gh_solicitudes_tramites WHERE empleado_id = $1 GROUP BY estado`, [empId]),
                pool.query(`SELECT estado, COUNT(*)::int AS total FROM gh_permisos WHERE empleado_id = $1 GROUP BY estado`, [empId])
            ]);
            return res.json({ tramites: tramites.rows, permisos: permisos.rows, alertas: [] });
        }

        const [tramites, permisos, alertas] = await Promise.all([
            pool.query(`SELECT estado, COUNT(*)::int AS total FROM gh_solicitudes_tramites GROUP BY estado`),
            pool.query(`SELECT estado, COUNT(*)::int AS total FROM gh_permisos GROUP BY estado`),
            pool.query(`SELECT * FROM gh_alertas WHERE leida = false ORDER BY created_at DESC LIMIT 20`)
        ]);
        res.json({ tramites: tramites.rows, permisos: permisos.rows, alertas: alertas.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.put('/alertas/:id/leer', async (req, res) => {
    if (esOperario(req)) return res.status(403).json({ error: 'No autorizado.' });
    try {
        await pool.query('UPDATE gh_alertas SET leida = true WHERE id = $1', [req.params.id]);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/empleados', async (req, res) => {
    try {
        if (esOperario(req) && req.ghUser.empleado_id) {
            const result = await pool.query(
                'SELECT id, nombres, apellidos, cedula, cargo, email, telefono FROM empleados WHERE id = $1',
                [req.ghUser.empleado_id]
            );
            return res.json(result.rows);
        }
        const result = await pool.query('SELECT id, nombres, apellidos, cedula, cargo, email, telefono FROM empleados ORDER BY nombres, apellidos');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== PARTE 1: TRÁMITES ADMINISTRATIVOS ====================
router.get('/tramites', async (req, res) => {
    try {
        if (esOperario(req) && req.ghUser.empleado_id) {
            const result = await pool.query(`
                SELECT t.*, e.nombres, e.apellidos, e.cedula, e.cargo, e.telefono, e.email AS empleado_email
                FROM gh_solicitudes_tramites t
                JOIN empleados e ON e.id = t.empleado_id
                WHERE t.empleado_id = $1
                ORDER BY t.created_at DESC
            `, [req.ghUser.empleado_id]);
            return res.json(result.rows);
        }

        const result = await pool.query(`
            SELECT t.*, e.nombres, e.apellidos, e.cedula, e.cargo, e.telefono, e.email AS empleado_email
            FROM gh_solicitudes_tramites t
            JOIN empleados e ON e.id = t.empleado_id
            ORDER BY t.created_at DESC
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/tramites', async (req, res) => {
    try {
        let { empleado_id, tipo_tramite, dirigido_a, motivo, finalidad, incluir_salario, telefono_whatsapp } = req.body;
        if (esOperario(req) && req.ghUser.empleado_id) {
            empleado_id = req.ghUser.empleado_id;
        }
        if (!empleado_id || !tipo_tramite || !motivo || !finalidad) {
            return res.status(400).json({ error: 'Empleado, tipo de trámite, motivo y finalidad son obligatorios.' });
        }

        // Actualizar teléfono WhatsApp en tabla empleados si el usuario lo indicó
        if (telefono_whatsapp && String(telefono_whatsapp).trim()) {
            const telLimpio = String(telefono_whatsapp).replace(/\D/g, '');
            if (telLimpio.length >= 10) {
                await pool.query('UPDATE empleados SET telefono = $1 WHERE id = $2', [telLimpio, empleado_id]);
            }
        }

        const empRes = await pool.query('SELECT * FROM empleados WHERE id = $1', [empleado_id]);
        if (empRes.rows.length === 0) return res.status(404).json({ error: 'Empleado no encontrado.' });
        const emp = empRes.rows[0];

        const fechaLimite = sumarDiasHabiles(new Date(), 5);
        const ins = await pool.query(`
            INSERT INTO gh_solicitudes_tramites
                (empleado_id, tipo_tramite, dirigido_a, motivo, finalidad, incluir_salario, fecha_limite_respuesta, estado)
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDIENTE')
            RETURNING *
        `, [empleado_id, tipo_tramite, dirigido_a || 'A QUIEN INTERESE', motivo, finalidad, !!incluir_salario, fechaLimite]);

        const sol = ins.rows[0];
        const mensajeAlerta = `Nueva solicitud #${sol.id} (${tipo_tramite}) de ${emp.nombres} ${emp.apellidos}. Vence (5 días hábiles): ${fechaLimite}.`;

        await pool.query(
            `INSERT INTO gh_alertas (tipo, referencia_id, mensaje, destinatario_email) VALUES ($1, $2, $3, $4)`,
            ['TRAMITE_PENDIENTE', sol.id, mensajeAlerta, 'danna.carvajal@areconsa.com']
        );

        await enviarCorreoNotificacion(
            'danna.carvajal@areconsa.com',
            `[Areconsa GH] Nueva solicitud #${sol.id} - ${emp.nombres} ${emp.apellidos}`,
            `<p>Hola Danna,</p>
             <p>Se ha registrado una nueva solicitud en Gestión Humana:</p>
             <ul>
               <li><strong>Empleado:</strong> ${emp.nombres} ${emp.apellidos} (CC ${emp.cedula})</li>
               <li><strong>WhatsApp:</strong> ${emp.telefono || 'Sin registrar'}</li>
               <li><strong>Tipo:</strong> ${tipo_tramite}</li>
               <li><strong>Motivo:</strong> ${motivo}</li>
               <li><strong>Finalidad:</strong> ${finalidad}</li>
               <li><strong>Fecha límite (5 días hábiles):</strong> ${fechaLimite}</li>
             </ul>
             <p>Ingresa al sistema para validarla y enviarla a Gerencia.</p>`
        );

        res.status(201).json(sol);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Danna tramita y envía a Gerencia
router.put('/tramites/:id/tramitar', async (req, res) => {
    if (esOperario(req)) return res.status(403).json({ error: 'No autorizado para tramitar solicitudes.' });
    try {
        const { id } = req.params;
        const { fecha_ingreso, tipo_contrato, salario, observaciones_danna } = req.body;

        const upd = await pool.query(`
            UPDATE gh_solicitudes_tramites
            SET fecha_ingreso = $1,
                tipo_contrato = $2,
                salario = $3,
                observaciones_danna = $4,
                estado = 'EN_APROBACION_GERENCIA',
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $5
            RETURNING *
        `, [fecha_ingreso || null, tipo_contrato || null, salario || null, observaciones_danna || null, id]);

        if (upd.rows.length === 0) return res.status(404).json({ error: 'Solicitud no encontrada.' });

        await pool.query(
            `INSERT INTO gh_alertas (tipo, referencia_id, mensaje, destinatario_email) VALUES ($1, $2, $3, $4)`,
            ['APROBACION_GERENCIA', id, `Solicitud #${id} tramitada por Gestión Humana y pendiente de aprobación por Gerencia.`, 'gerencia@areconsa.com']
        );

        res.json(upd.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Gerencia aprueba -> genera PDF con firma de Eduard -> envía WhatsApp -> estado CERRADO
router.put('/tramites/:id/aprobar', async (req, res) => {
    if (esOperario(req)) return res.status(403).json({ error: 'Solo Gerencia puede aprobar solicitudes.' });
    try {
        const { id } = req.params;
        const { observaciones_gerencia, aprobado_por } = req.body || {};

        const solRes = await pool.query(`
            SELECT t.*, e.nombres, e.apellidos, e.cedula, e.cargo, e.telefono, e.email AS empleado_email
            FROM gh_solicitudes_tramites t
            JOIN empleados e ON e.id = t.empleado_id
            WHERE t.id = $1
        `, [id]);

        if (solRes.rows.length === 0) return res.status(404).json({ error: 'Solicitud no encontrada.' });
        const sol = solRes.rows[0];

        const { filename } = await generarPdfCertificacion(sol, sol);
        const pdfUrl = `${PUBLIC_API_BASE}/api/gestion-humana/tramites/${id}/pdf`;

        let whatsappEnviado = false;
        let whatsappSid = null;
        const telefonoDestino = normalizarTelefonoCO(sol.telefono);

        if (telefonoDestino && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_NUMBER) {
            try {
                const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
                const msg = await client.messages.create({
                    from: process.env.TWILIO_WHATSAPP_NUMBER,
                    to: `whatsapp:${telefonoDestino}`,
                    body: `Hola ${sol.nombres}, tu solicitud de ${sol.tipo_tramite.replace('_', ' ')} (#${sol.id}) ha sido aprobada y firmada por Areconsa. Puedes descargarla aquí: ${pdfUrl}`,
                    mediaUrl: [pdfUrl]
                });
                whatsappEnviado = true;
                whatsappSid = msg.sid;
            } catch (twErr) {
                console.error('[GH-WHATSAPP] Error enviando WhatsApp:', twErr.message);
            }
        }

        const upd = await pool.query(`
            UPDATE gh_solicitudes_tramites
            SET estado = 'CERRADO',
                observaciones_gerencia = $1,
                aprobado_por = $2,
                fecha_aprobacion = CURRENT_TIMESTAMP,
                pdf_filename = $3,
                whatsapp_enviado = $4,
                whatsapp_sid = $5,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $6
            RETURNING *
        `, [observaciones_gerencia || null, aprobado_por || 'Eduard Mosquera Vallejo', filename, whatsappEnviado, whatsappSid, id]);

        res.json({
            ...upd.rows[0],
            pdf_url: pdfUrl,
            telefono_destino: telefonoDestino
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== PARTE 2: PERMISOS DE EMPLEADOS ====================
router.get('/permisos', async (req, res) => {
    try {
        if (esOperario(req) && req.ghUser.empleado_id) {
            const result = await pool.query(`
                SELECT p.*, e.nombres, e.apellidos, e.cedula, e.cargo, e.telefono
                FROM gh_permisos p
                JOIN empleados e ON e.id = p.empleado_id
                WHERE p.empleado_id = $1
                ORDER BY p.created_at DESC
            `, [req.ghUser.empleado_id]);
            return res.json(result.rows);
        }
        const result = await pool.query(`
            SELECT p.*, e.nombres, e.apellidos, e.cedula, e.cargo, e.telefono
            FROM gh_permisos p
            JOIN empleados e ON e.id = p.empleado_id
            ORDER BY p.created_at DESC
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/permisos', uploadSoporte.single('soporte'), async (req, res) => {
    try {
        let { empleado_id, tipo_permiso, fecha_inicio, fecha_fin, horas_totales, motivo } = req.body;
        if (esOperario(req) && req.ghUser.empleado_id) {
            empleado_id = req.ghUser.empleado_id;
        }
        if (!empleado_id || !tipo_permiso || !fecha_inicio || !fecha_fin || !motivo) {
            return res.status(400).json({ error: 'Todos los campos del permiso son obligatorios.' });
        }

        const soporteFilename = req.file ? req.file.filename : null;
        const ins = await pool.query(`
            INSERT INTO gh_permisos (empleado_id, tipo_permiso, fecha_inicio, fecha_fin, horas_totales, motivo, soporte_filename, estado)
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDIENTE')
            RETURNING *
        `, [empleado_id, tipo_permiso, fecha_inicio, fecha_fin, horas_totales || null, motivo, soporteFilename]);

        const perm = ins.rows[0];
        await pool.query(
            `INSERT INTO gh_alertas (tipo, referencia_id, mensaje, destinatario_email) VALUES ($1, $2, $3, $4)`,
            ['PERMISO_PENDIENTE', perm.id, `Nueva solicitud de permiso #${perm.id} (${tipo_permiso}).`, 'danna.carvajal@areconsa.com']
        );

        res.status(201).json(perm);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.put('/permisos/:id/estado', async (req, res) => {
    if (esOperario(req)) return res.status(403).json({ error: 'No autorizado para aprobar permisos.' });
    try {
        const { id } = req.params;
        const { estado, observaciones, aprobado_por } = req.body;
        if (!['APROBADO', 'RECHAZADO', 'PENDIENTE'].includes(estado)) {
            return res.status(400).json({ error: 'Estado inválido.' });
        }
        const upd = await pool.query(`
            UPDATE gh_permisos
            SET estado = $1,
                observaciones = $2,
                aprobado_por = $3,
                fecha_decision = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $4
            RETURNING *
        `, [estado, observaciones || null, aprobado_por || 'Gestión Humana', id]);

        if (upd.rows.length === 0) return res.status(404).json({ error: 'Permiso no encontrado.' });
        res.json(upd.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
