require('dotenv').config({ path: __dirname + '/.env' });
const { Pool } = require('pg');
const cron = require('node-cron');
const twilio = require('twilio');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const WHATSAPP_FROM = 'whatsapp:+18654217271';

// Reemplazar con los Template SID (HX...) cuando Twilio los apruebe
const SID_AVISO_MANANA = 'HX_REEMPLAZAR_AVISO_MANANA';
const SID_TARJETA_CUMPLE = 'HX_REEMPLAZAR_TARJETA_CUMPLE';

// Número(s) de Gestión Humana / Dirección que reciben el aviso 1 día antes
const DESTINATARIOS_AVISO = (process.env.ALERTAS_CUMPLE_DESTINATARIOS || '').split(',').map(x => x.trim()).filter(Boolean);

// Banco de oraciones católicas cortas (se elige una distinta en cada envío)
const ORACIONES_CUMPLEANOS = [
  'Señor, gracias por la vida de nuestro compañero; concédele salud, paz y sabiduría en este nuevo año. Amén.',
  'Que Dios te bendiga y te guarde, haga resplandecer su rostro sobre ti y te conceda su paz hoy y siempre. Amén.',
  'Padre Celestial, derrama tus bendiciones sobre este nuevo año de vida, iluminando cada paso de su camino y el de su familia. Amén.',
  'Gracias, Señor, por el don de su vida; acompáñalo con tu gracia, fortaleza y alegría en cada proyecto que emprenda. Amén.',
  'Que la Virgen María te cubra con su manto y el Señor renueve tus fuerzas y esperanzas en este día especial. Amén.',
  'Señor Jesús, te pedimos que colmes este nuevo año de salud, prosperidad y momentos de profunda felicidad junto a los suyos. Amén.',
  'Bendito seas, Dios nuestro, por un año más de vida; guía siempre su corazón con fe, amor y serenidad. Amén.',
  'Que el Espíritu Santo ilumine tus decisiones y llene tu hogar de armonía, gratitud y abundantes bendiciones. Amén.',
  'Señor, pon tu mano protectora sobre su vida y su trabajo, y regálale un año colmado de paz y frutos buenos. Amén.',
  'Te encomendamos al Señor en tu cumpleaños para que su amor te fortalezca y su luz brille siempre en tu camino. Amén.',
];

let ultimoIndiceOracion = -1;
function obtenerOracionDinamica() {
  let idx;
  do {
    idx = Math.floor(Math.random() * ORACIONES_CUMPLEANOS.length);
  } while (idx === ultimoIndiceOracion && ORACIONES_CUMPLEANOS.length > 1);
  ultimoIndiceOracion = idx;
  return ORACIONES_CUMPLEANOS[idx];
}

async function revisarCumpleanos(modoTest = false) {
  console.log(`[Cumpleaños] Ejecutando revisión... (modoTest=${modoTest})`);

  // 1. Aviso 1 día antes (quienes cumplen mañana)
  const { rows: manana } = await pool.query(`
    SELECT nombres, apellidos, cargo
    FROM empleados
    WHERE activo = TRUE
      AND fecha_nacimiento IS NOT NULL
      AND EXTRACT(MONTH FROM fecha_nacimiento) = EXTRACT(MONTH FROM (CURRENT_DATE + INTERVAL '1 day'))
      AND EXTRACT(DAY FROM fecha_nacimiento) = EXTRACT(DAY FROM (CURRENT_DATE + INTERVAL '1 day'))
    ORDER BY nombres;
  `);

  if (manana.length > 0) {
    const fechaManana = new Date(Date.now() + 86400000).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'long',
    });
    const lista = manana
      .map((e) => `${e.nombres} ${e.apellidos}${e.cargo ? ` (${e.cargo})` : ''}`)
      .join(', ');

    for (const num of DESTINATARIOS_AVISO) {
      if (modoTest) {
        console.log(`[TEST Aviso Mañana] -> ${num}: ${fechaManana} | ${lista}`);
      } else {
        await client.messages.create({
          from: WHATSAPP_FROM,
          to: `whatsapp:${num}`,
          contentSid: SID_AVISO_MANANA,
          contentVariables: JSON.stringify({ '1': fechaManana, '2': lista }),
        });
        console.log(`[Cumpleaños] Aviso enviado a ${num}`);
      }
    }
  } else {
    console.log('[Cumpleaños] Nadie cumple años mañana.');
  }

  // 2. Felicitación el mismo día (quienes cumplen hoy)
  const { rows: hoy } = await pool.query(`
    SELECT id, nombres, apellidos, telefono
    FROM empleados
    WHERE activo = TRUE
      AND fecha_nacimiento IS NOT NULL
      AND telefono IS NOT NULL
      AND TRIM(telefono) <> ''
      AND EXTRACT(MONTH FROM fecha_nacimiento) = EXTRACT(MONTH FROM CURRENT_DATE)
      AND EXTRACT(DAY FROM fecha_nacimiento) = EXTRACT(DAY FROM CURRENT_DATE)
    ORDER BY nombres;
  `);

  if (hoy.length > 0) {
    for (const emp of hoy) {
      const primerNombre = emp.nombres.trim().split(' ')[0];
      const nombreFormateado =
        primerNombre.charAt(0).toUpperCase() + primerNombre.slice(1).toLowerCase();
      const oracion = obtenerOracionDinamica();

      if (modoTest) {
        console.log(`[TEST Tarjeta Hoy] -> ${emp.telefono} (${nombreFormateado})`);
        console.log(`   Oración seleccionada: ${oracion}`);
      } else {
        await client.messages.create({
          from: WHATSAPP_FROM,
          to: `whatsapp:${emp.telefono.trim()}`,
          contentSid: SID_TARJETA_CUMPLE,
          contentVariables: JSON.stringify({ '1': nombreFormateado, '2': oracion }),
        });
        console.log(`[Cumpleaños] Tarjeta enviada a ${emp.nombres} (${emp.telefono})`);
      }
    }
  } else {
    console.log('[Cumpleaños] Nadie cumple años hoy.');
  }
}

function iniciarCronCumpleanos() {
  // Todos los días a las 8:00 AM hora Colombia
  cron.schedule(
    '0 8 * * *',
    () => {
      revisarCumpleanos(false).catch((err) =>
        console.error('[Cumpleaños] Error en cron:', err.message)
      );
    },
    { timezone: 'America/Bogota' }
  );
  console.log('[Cumpleaños] Cron programado todos los días a las 08:00 (America/Bogota).');
}

if (require.main === module) {
  const modoTest = process.argv.includes('--test');
  revisarCumpleanos(modoTest)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { iniciarCronCumpleanos, revisarCumpleanos };
