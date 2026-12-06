require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const pool = require('./database');
const { enviarSMS } = require('./smsService');

async function ejecutarAlertasSMS(diasAnticipacion = 30) {
  const { rows: destinatarios } = await pool.query(
    `SELECT id, nombre, telefono FROM destinatarios_alertas WHERE activo = true`
  );

  if (destinatarios.length === 0) {
    console.log('No hay destinatarios activos en destinatarios_alertas.');
    return { enviados: 0, errores: 0 };
  }

  const { rows: documentos } = await pool.query(`
    SELECT
      de.id AS documento_id,
      e.placa,
      e.tipo AS tipo_equipo,
      de.tipo_documento,
      TO_CHAR(de.fecha_vencimiento, 'YYYY-MM-DD') AS fecha_venc,
      (de.fecha_vencimiento - CURRENT_DATE) AS dias_restantes
    FROM documentos_equipo de
    JOIN equipos e ON de.equipo_id = e.id
    WHERE de.fecha_vencimiento <= CURRENT_DATE + ($1 * INTERVAL '1 day')
    ORDER BY de.fecha_vencimiento ASC
  `, [diasAnticipacion]);

  let enviados = 0;
  let errores = 0;

  for (const doc of documentos) {
    const estadoTxt = doc.dias_restantes < 0
      ? `VENCIDO hace ${Math.abs(doc.dias_restantes)} dias`
      : doc.dias_restantes === 0
        ? 'VENCE HOY'
        : `vence en ${doc.dias_restantes} dias`;

    const mensaje = `ARECONSA ALERTA: ${doc.tipo_documento} de ${doc.tipo_equipo} ${doc.placa} ${estadoTxt} (${doc.fecha_venc}).`;

    for (const dest of destinatarios) {
      // Evitar duplicados el mismo día para el mismo documento y celular
      const { rows: yaEnviado } = await pool.query(`
        SELECT 1 FROM sms_envios_log
        WHERE documento_id = $1 AND destinatario_id = $2
          AND fecha_envio = CURRENT_DATE AND estado = 'ENVIADO'
        LIMIT 1
      `, [doc.documento_id, dest.id]);

      if (yaEnviado.length > 0) continue;

      try {
        const sid = await enviarSMS(dest.telefono, mensaje);
        await pool.query(`
          INSERT INTO sms_envios_log (documento_id, destinatario_id, telefono, mensaje, estado, twilio_sid)
          VALUES ($1, $2, $3, $4, 'ENVIADO', $5)
        `, [doc.documento_id, dest.id, dest.telefono, mensaje, sid]);
        enviados++;
      } catch (err) {
        await pool.query(`
          INSERT INTO sms_envios_log (documento_id, destinatario_id, telefono, mensaje, estado, error_detalle)
          VALUES ($1, $2, $3, $4, 'ERROR', $5)
        `, [doc.documento_id, dest.id, dest.telefono, mensaje, err.message]);
        console.error(`Error enviando a ${dest.telefono}:`, err.message);
        errores++;
      }
    }
  }

  console.log(`Resumen alertas SMS -> Enviados: ${enviados}, Errores: ${errores}`);
  return { enviados, errores };
}

// Permite ejecutarse directamente desde terminal o Cron
if (require.main === module) {
  ejecutarAlertasSMS(30)
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Fallo crítico en verificarAlertasSMS:', err);
      process.exit(1);
    });
}

module.exports = { ejecutarAlertasSMS };
