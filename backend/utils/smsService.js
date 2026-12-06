require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const twilio = require('twilio');

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

async function enviarSMS(to, body) {
  const numero = to.startsWith('+') ? to : `+57${to.replace(/\D/g, '')}`;
  const mode = (process.env.SMS_MODE || 'simulado').toLowerCase();

  if (mode !== 'produccion') {
    console.log(`[SMS SIMULADO] Para: ${numero} | Mensaje: ${body}`);
    return `SIM-${Date.now()}`;
  }

  const msg = await client.messages.create({
    body,
    from: process.env.TWILIO_PHONE_NUMBER,
    to: numero
  });
  return msg.sid;
}

module.exports = { enviarSMS };
