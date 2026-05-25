require('dotenv').config();
const axios = require('axios');

const GRAPH_API = 'https://graph.facebook.com/v19.0';
const POLL_INTERVAL_MS = 5000;
const MAX_RETRIES = 10;

async function publishToInstagram({ videoUrl, caption }) {
  console.log('📸 Publishing Reel to Instagram...');

  const userId = process.env.IG_USER_ID;
  const token = process.env.IG_ACCESS_TOKEN;

  if (!userId || !token) throw new Error('IG_USER_ID and IG_ACCESS_TOKEN must be set');

  // Step 1 — Create media container
  console.log('   Step 1/3: Creating media container...');
  const containerRes = await axios.post(`${GRAPH_API}/${userId}/media`, null, {
    params: { media_type: 'REELS', video_url: videoUrl, caption, access_token: token },
  });

  const containerId = containerRes.data?.id;
  if (!containerId) throw new Error(`Failed to create IG container: ${JSON.stringify(containerRes.data)}`);
  console.log(`   Container ID: ${containerId}`);

  // Step 2 — Poll until processing finishes
  console.log('   Step 2/3: Waiting for video processing...');
  let finished = false;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    await sleep(POLL_INTERVAL_MS);
    const statusRes = await axios.get(`${GRAPH_API}/${containerId}`, {
      params: { fields: 'status_code,status', access_token: token },
    });
    const statusCode = statusRes.data?.status_code;
    console.log(`   Attempt ${attempt}/${MAX_RETRIES}: status_code = ${statusCode}`);
    if (statusCode === 'FINISHED') { finished = true; break; }
    if (statusCode === 'ERROR') throw new Error(`Instagram processing error: ${JSON.stringify(statusRes.data)}`);
  }
  if (!finished) throw new Error('Instagram container timed out');

  // Step 3 — Publish
  console.log('   Step 3/3: Publishing Reel...');
  const publishRes = await axios.post(`${GRAPH_API}/${userId}/media_publish`, null, {
    params: { creation_id: containerId, access_token: token },
  });

  const mediaId = publishRes.data?.id;
  if (!mediaId) throw new Error(`Failed to publish IG Reel: ${JSON.stringify(publishRes.data)}`);

  console.log(`✅ Instagram Reel published! Media ID: ${mediaId}`);
  return mediaId;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = { publishToInstagram };
