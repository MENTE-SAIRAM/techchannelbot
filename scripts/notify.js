require('dotenv').config();
const axios = require('axios');

async function notifyWhatsApp(message) {
  const phone = process.env.WA_PHONE;
  const apikey = process.env.WA_API_KEY;

  if (!phone || !apikey) {
    console.warn('⚠️  WA_PHONE or WA_API_KEY not set — skipping WhatsApp notification');
    return;
  }

  try {
    await axios.get('https://api.callmebot.com/whatsapp.php', {
      params: { phone, apikey, text: message },
      timeout: 10000,
    });
    console.log('📱 WhatsApp notification sent');
  } catch (err) {
    console.warn(`⚠️  WhatsApp notification failed: ${err.message}`);
  }
}

module.exports = { notifyWhatsApp };
