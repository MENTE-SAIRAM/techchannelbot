require('dotenv').config();
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const PEXELS_API = 'https://api.pexels.com/videos/search';

// Words that add noise to Pexels search queries
const NOISE = new Set([
  'shot', 'close', 'wide', 'angle', 'camera', 'cinematic', 'lighting',
  'depth', 'field', 'shallow', 'bokeh', 'vertical', 'seconds', 'scene',
  'footage', 'clip', 'with', 'and', 'the', 'from', 'into', 'through',
  'over', 'under', 'slow', 'motion', 'timelapse', 'aerial', 'drone',
  'convey', 'sense', 'faint', 'glow', 'showing', 'reveal', 'detailed',
  'themed', 'tech', 'describe', 'mood', 'subjects',
]);

// Tech-specific fallback queries so Pexels always returns relevant footage
const TECH_FALLBACKS = [
  'server room',
  'coding computer',
  'data center',
  'programming laptop',
  'network technology',
  'software developer',
];

function extractSearchQuery(prompt) {
  const words = prompt
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !NOISE.has(w));

  return words.slice(0, 3).join(' ') || TECH_FALLBACKS[Math.floor(Math.random() * TECH_FALLBACKS.length)];
}

async function fetchPexelsVideo(prompt, sceneIndex = 1, outputPath) {
  const query = extractSearchQuery(prompt);
  console.log(`🎬 Fetching Pexels clip ${sceneIndex}: "${query}"...`);

  let videos = [];

  // Randomise the page so different runs return different clips for the same query
  const randomPage = Math.floor(Math.random() * 3) + 1;

  // Primary search
  const searchRes = await axios.get(PEXELS_API, {
    headers: { Authorization: process.env.PEXELS_API_KEY },
    params: { query, per_page: 15, page: randomPage, orientation: 'portrait' },
  });
  videos = searchRes.data?.videos || [];

  // Fallback: try page 1 if the random page had no results
  if (videos.length === 0 && randomPage > 1) {
    const fbRes1 = await axios.get(PEXELS_API, {
      headers: { Authorization: process.env.PEXELS_API_KEY },
      params: { query, per_page: 15, page: 1, orientation: 'portrait' },
    });
    videos = fbRes1.data?.videos || [];
  }

  // Fallback to a generic tech query if still no results
  if (videos.length === 0) {
    const fallback = TECH_FALLBACKS[sceneIndex % TECH_FALLBACKS.length];
    console.log(`   ↩ No results for "${query}", trying fallback: "${fallback}"`);
    const fbRes = await axios.get(PEXELS_API, {
      headers: { Authorization: process.env.PEXELS_API_KEY },
      params: { query: fallback, per_page: 15, orientation: 'portrait' },
    });
    videos = fbRes.data?.videos || [];
  }

  if (videos.length === 0) throw new Error(`No Pexels videos found for: "${query}"`);

  // Pick a random video from the results instead of always the first
  const picked = videos[Math.floor(Math.random() * videos.length)];
  const videoFiles = picked.video_files;
  const portrait = videoFiles
    .filter((f) => f.link && f.height >= f.width)
    .sort((a, b) => Math.abs(a.height - 1920) - Math.abs(b.height - 1920));

  const best = portrait[0] || videoFiles[0];
  console.log(`   Selected: ${best.width}x${best.height} (${best.quality})`);

  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  const download = await axios.get(best.link, { responseType: 'stream' });
  const writer = fs.createWriteStream(outputPath);

  await new Promise((resolve, reject) => {
    download.data.pipe(writer);
    writer.on('finish', resolve);
    writer.on('error', reject);
  });

  console.log(`✅ Clip ${sceneIndex} saved: ${outputPath}`);
  return outputPath;
}

module.exports = { fetchPexelsVideo };
