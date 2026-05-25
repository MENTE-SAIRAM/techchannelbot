require('dotenv').config();
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const VOICE_ID = 'EXAVITQu4vr4xnSDxMaL'; // ElevenLabs "Sarah" — calm, clear, great for tech explainers
const OUTPUT_PATH = path.join(__dirname, '..', 'output', 'voice.mp3');

async function generateVoice(narration) {
  console.log('🎙️  Generating voiceover with ElevenLabs...');

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`;

  const response = await axios.post(
    url,
    {
      text: narration,
      model_id: 'eleven_turbo_v2_5',
      voice_settings: {
        stability: 0.55,
        similarity_boost: 0.75,
        style: 0.0,
        use_speaker_boost: true,
      },
    },
    {
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      responseType: 'arraybuffer',
    }
  );

  const outputDir = path.dirname(OUTPUT_PATH);
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  fs.writeFileSync(OUTPUT_PATH, Buffer.from(response.data));
  console.log(`✅ Voice saved to: ${OUTPUT_PATH}`);
  return OUTPUT_PATH;
}

module.exports = { generateVoice };
