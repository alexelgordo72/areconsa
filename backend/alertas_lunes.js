require('dotenv').config();
const { Pool } = require('pg');
const cron = require('node-cron');
const twilio = require('twilio');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

const twilioClient = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

const TEMPLATE_RESUMEN_DOCUMENTOS = 'HXa24d8f7389f4b3a98d0b00b95de09362';

function obtenerDestinatarios() {
    const raw = process.env.ALERTAS_WHATSAPP_DESTINATARIOS || '';
    if (!raw) console.warn('Sin ALERTAS_WHATSAPP_DESTINATARIOS en .env');

    return raw
        .split(',')
        .map(num => num.replace(/\s+/g, '').trim())
        .filter(Boolean)
        .map(num => (num.startsWith('whatsapp:') ? num : `whatsapp:${num}`));
}

async function enviarAlertasLunes() {
    try {
        const { rows } = await pool.query(`
            SELECT 
                COALESCE(e.placa, e.numero_serie, 'ID-' || e.id) AS equipo,
                e.tipo,
                d.tipo_documento,
                TO_CHAR(d.fecha_vencimiento, 'YYYY-MM-DD') AS vence,
                (d.fecha_vencimiento - CURRENT_DATE) AS dias_restantes
            FROM documentos_equipo d
            JOIN equipos e ON e.id = d.equipo_id
            WHERE d.fecha_vencimiento <= CURRENT_DATE + INTERVAL '30 days'
            ORDER BY d.fecha_vencimiento ASC
        `);

        if (rows.length === 0) {
            console.log('✅ Lunes sin alertas de documentos. No se envió WhatsApp.');
            return;
        }

        const vencidos = rows.filter(r => r.dias_restantes < 0);
        const porVencer = rows.filter(r => r.dias_restantes >= 0);
        const destinatarios = obtenerDestinatarios();

        const variables = JSON.stringify({
            '1': String(vencidos.length),
            '2': String(porVencer.length)
        });

        for (const destino of destinatarios) {
            try {
                const res = await twilioClient.messages.create({
                    from: process.env.TWILIO_WHATSAPP_NUMBER,
                    to: destino,
                    contentSid: TEMPLATE_RESUMEN_DOCUMENTOS,
                    contentVariables: variables
                });
                console.log(`📨 WhatsApp enviado a ${destino} (${rows.length} items). SID: ${res.sid}`);
            } catch (errEnvio) {
                console.error(`❌ Error enviando a ${destino}:`, errEnvio.message);
            }
        }
    } catch (err) {
        console.error('❌ Error consultando alertas de documentos:', err.message);
    }
}

// Si se ejecuta con --test, dispara el envío de inmediato
if (process.argv.includes('--test')) {
    enviarAlertasLunes().then(() => process.exit(0));
} else {
    // Todos los lunes a las 8:00 AM (hora Colombia)
    cron.schedule('0 8 * * 1', () => {
        console.log('⏰ Ejecutando revisión semanal de alertas (Lunes)...');
        enviarAlertasLunes();
    }, { timezone: 'America/Bogota' });
}

module.exports = { enviarAlertasLunes };
