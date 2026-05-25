require('dotenv').config();
const cron = require('node-cron');
const path = require('path');
const fs = require('fs');

const { generateScript } = require('./scripts/generateScript');
const { generateVoice } = require('./scripts/generateVoice');
const { fetchPexelsVideo } = require('./scripts/generateVideo');
const { mergeMedia, concatenateClips } = require('./scripts/mergeMedia');
const { uploadToYouTube } = require('./scripts/youtube');
const { publishToInstagram } = require('./scripts/instagram');
const { notifyWhatsApp } = require('./scripts/notify');

// ─── Topics ───────────────────────────────────────────────────────────────────
const TOPICS = [
  // How the Internet Works
  'How DNS actually works — your phone\'s phonebook explained',
  'What happens in milliseconds when you type a URL',
  'How HTTP and HTTPS work under the hood',
  'What is TCP/IP and why the internet depends on it',
  'How Wi-Fi actually transmits data through the air',
  'What is a CDN and why websites load faster because of it',
  'How routers decide where to send your data packets',
  'What happens when a website goes down',
  'How the internet backbone physically connects the world',
  'What is latency and why it matters more than speed',

  // Backend Development
  'What does a backend engineer actually do all day',
  'How REST APIs work — the backbone of every modern app',
  'What is a web server and how does it handle requests',
  'How session tokens and JWTs keep you logged in',
  'What is middleware and why every backend uses it',
  'How load balancers distribute traffic across servers',
  'What is a reverse proxy and why Nginx is everywhere',
  'How microservices replaced monolithic applications',
  'What is rate limiting and how it protects your API',
  'How webhooks work and why they\'re better than polling',

  // Databases
  'SQL vs NoSQL — when to use which and why',
  'How database indexes make queries 1000x faster',
  'What is database sharding and when do you need it',
  'How transactions and ACID properties prevent data corruption',
  'What is an ORM and does it hurt your database performance',
  'How PostgreSQL stores data on disk',
  'What is Redis and why developers use it as a cache',
  'How database replication keeps your data safe',
  'What are database joins and how they actually work',
  'How MongoDB stores documents differently from SQL tables',

  // Programming Concepts
  'What is recursion and why it confuses most beginners',
  'How garbage collection works in modern programming languages',
  'What is Big O notation — explained simply',
  'Pointers explained — the concept that trips up every beginner',
  'What is functional programming and why developers love it',
  'How async/await actually works under the hood',
  'What are closures and why JavaScript developers must know them',
  'How compilers turn code into something computers understand',
  'What is the difference between compiled and interpreted languages',
  'How regular expressions work and when to use them',

  // Algorithms & Data Structures
  'Binary search explained — why it\'s so much faster',
  'How hash tables work — the most used data structure',
  'Why quicksort is faster than bubble sort — the math',
  'What is a linked list and when is it better than an array',
  'How graph algorithms power Google Maps and social networks',
  'What is a binary tree and how does it organise data',
  'How dynamic programming solves impossible problems',
  'Stack vs Queue — when to use each data structure',
  'How the two-pointer technique solves array problems fast',
  'Breadth-first vs depth-first search explained visually',

  // System Design
  'How Netflix handles 250 million users without crashing',
  'How WhatsApp sends 100 billion messages a day',
  'What is eventual consistency and why distributed systems need it',
  'How Google Search indexes the entire internet',
  'What is the CAP theorem every engineer must understand',
  'How Uber matches drivers to riders in real time',
  'What is a message queue and why Kafka is everywhere',
  'How Dropbox syncs your files across every device instantly',
  'What is horizontal vs vertical scaling — the difference explained',
  'How Twitter\'s timeline feed gets generated in milliseconds',

  // DevOps & Cloud
  'What is Docker and why every developer is using it',
  'How Kubernetes orchestrates thousands of containers',
  'What is CI/CD and how it automates software deployment',
  'How cloud computing actually works — AWS, GCP, Azure explained',
  'What is Infrastructure as Code and why it matters',
  'How Git actually stores your code history',
  'What is a container vs a virtual machine — the key difference',
  'How GitHub Actions automates your development workflow',
  'What is serverless computing and when to use it',
  'How blue-green deployments enable zero-downtime releases',

  // Security
  'How passwords are actually stored — never in plain text',
  'What is SQL injection and how hackers exploit it',
  'How SSL/TLS encrypts everything you send online',
  'What is OAuth2 and how "Login with Google" actually works',
  'How two-factor authentication stops hackers cold',
  'What is a man-in-the-middle attack and how to prevent it',
  'How cross-site scripting (XSS) attacks work',
  'What is a DDoS attack and how servers survive them',
  'How public key cryptography secures the internet',
  'What is a zero-day vulnerability and why it\'s so dangerous',

  // Frontend & Web
  'How the browser renders a webpage — the full process',
  'What is the DOM and how JavaScript manipulates it',
  'How CSS layout actually works — flexbox and grid explained',
  'What is the virtual DOM and why React uses it',
  'How browser caching makes websites load instantly',
  'What is WebSocket and how real-time apps are built',
  'How Service Workers enable offline web apps',
  'What is WebAssembly and why it\'s the future of the web',
  'How JavaScript event loop works — the most misunderstood concept',
  'What is server-side rendering vs client-side rendering',

  // AI & Machine Learning
  'How neural networks actually learn — backpropagation explained',
  'What is a large language model and how ChatGPT works',
  'How image recognition AI sees and identifies objects',
  'What is overfitting and why AI models fail in real life',
  'How recommendation algorithms decide what you see next',
  'What is reinforcement learning — the AI that taught itself chess',
  'How transformers revolutionised natural language processing',
  'What is an embedding and how AI understands meaning',
  'How diffusion models generate images from text',
  'What is RAG and why it makes AI more accurate',

  // Operating Systems
  'How your operating system manages memory',
  'What is a process vs a thread — the core difference',
  'How the Linux kernel manages hardware access',
  'What is a deadlock and how operating systems prevent it',
  'How file systems store and retrieve data on your hard drive',
  'What happens when you press the power button on your PC',
  'How context switching lets your CPU run multiple programs',
  'What is virtual memory and why your computer pretends to have more RAM',
  'How the Linux shell interprets and executes your commands',
  'What is an interrupt and how the CPU responds to events',

  // Networking
  'What is a subnet mask and how IP addressing works',
  'How firewalls decide what network traffic to allow',
  'What is NAT and how your router hides your devices',
  'How VPNs route and encrypt your internet traffic',
  'What is the OSI model and why network engineers use it',
  'How Ethernet physically transmits data between computers',
  'What is DHCP and how your device gets an IP address automatically',
  'How SSH securely connects you to remote servers',
  'What is anycast routing and how Cloudflare uses it',
  'How packet loss ruins video calls — the science behind it',

  // Version Control & Collaboration
  'How Git branching keeps development teams from stepping on each other',
  'What happens during a Git merge vs a rebase',
  'How pull requests became the backbone of open source',
  'What is semantic versioning and why software uses it',
  'How monorepos changed how big tech companies manage code',
  'What is trunk-based development and why Google uses it',
  'How code review catches bugs before they reach production',
  'What is a Git cherry-pick and when to use it',
  'How Git stash saves your work without a commit',
  'What is a Git hook and how it automates your workflow',

  // Programming Languages
  'Why Python became the most popular language in the world',
  'How Rust prevents memory bugs without a garbage collector',
  'Why JavaScript runs everywhere — browser, server, and mobile',
  'How Go achieves concurrency better than most languages',
  'What makes Haskell the purest functional language',
  'Why C is still the most important language ever written',
  'How TypeScript makes JavaScript safer at scale',
  'What is Kotlin and why Android developers switched from Java',
  'How WebAssembly lets you run C and Rust in the browser',
  'Why Lua is the most embedded scripting language you\'ve never heard of',

  // Tools & Productivity
  'How Vim makes developers code at the speed of thought',
  'What is a debugger and how to use it like a professional',
  'How linters and formatters keep codebases consistent',
  'What is a profiler and how to find performance bottlenecks',
  'How package managers like npm, pip, and cargo work',
  'What is a build system and why large projects need one',
  'How environment variables keep secrets out of your code',
  'What is a dotfile and how developers customise their terminal',
  'How tmux lets developers manage multiple terminal sessions',
  'What is Postman and how developers test APIs before writing code',
];

// ─── Main Pipeline ────────────────────────────────────────────────────────────

const USED_TOPICS_FILE = path.join(__dirname, 'output', 'used_topics.json');

function loadUsedTopics() {
  try {
    if (fs.existsSync(USED_TOPICS_FILE)) {
      return new Set(JSON.parse(fs.readFileSync(USED_TOPICS_FILE, 'utf8')));
    }
  } catch (_) {}
  return new Set();
}

function saveUsedTopics(set) {
  const dir = path.dirname(USED_TOPICS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(USED_TOPICS_FILE, JSON.stringify([...set]), 'utf8');
}

const usedTopics = loadUsedTopics();

// ─── Upload Queue (retry when YouTube quota resets) ───────────────────────────

const UPLOAD_QUEUE_FILE = path.join(__dirname, 'output', 'upload_queue.json');

function loadQueue() {
  try {
    if (fs.existsSync(UPLOAD_QUEUE_FILE))
      return JSON.parse(fs.readFileSync(UPLOAD_QUEUE_FILE, 'utf8'));
  } catch (_) {}
  return [];
}

function saveQueue(queue) {
  const dir = path.dirname(UPLOAD_QUEUE_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(UPLOAD_QUEUE_FILE, JSON.stringify(queue, null, 2), 'utf8');
}

function addToQueue(item) {
  const queue = loadQueue();
  queue.push({ ...item, queuedAt: new Date().toISOString() });
  saveQueue(queue);
  console.log(`   📥 Saved to upload queue (${queue.length} pending)`);
}

function isQuotaError(err) {
  return err.message.includes('429') || err.message.toLowerCase().includes('quota');
}

async function drainQueue() {
  const queue = loadQueue();
  if (queue.length === 0) return;

  console.log(`\n📤 Upload queue: ${queue.length} pending video(s) — retrying now...`);
  const remaining = [];

  for (const item of queue) {
    try {
      const videoId = await uploadToYouTube({
        filePath: item.filePath,
        title: item.title,
        description: item.description,
        tags: item.tags,
      });
      console.log(`   ✅ Queued upload done: "${item.topic}" → https://youtu.be/${videoId}`);
      await notifyWhatsApp(`✅ Queued video uploaded\nTopic: ${item.topic}\nYouTube: https://youtu.be/${videoId}`);
    } catch (err) {
      if (isQuotaError(err)) {
        console.warn(`   ⏳ Still quota-limited — keeping "${item.topic}" in queue`);
        remaining.push(item);
      } else {
        console.error(`   ❌ Queued upload failed (dropping): ${item.topic} — ${err.message}`);
      }
    }
  }

  saveQueue(remaining);
  if (remaining.length === 0) console.log('   ✅ Queue cleared\n');
}

function pickTopic(override) {
  if (override) return override;
  const remaining = TOPICS.filter((t) => !usedTopics.has(t));
  // Reset cycle once all topics have been used
  if (remaining.length === 0) {
    usedTopics.clear();
    console.log('♻️  All topics used — starting fresh cycle');
  }
  const pool = remaining.length > 0 ? remaining : TOPICS;
  const topic = pool[Math.floor(Math.random() * pool.length)];
  usedTopics.add(topic);
  saveUsedTopics(usedTopics);
  return topic;
}

async function runPipeline(topicOverride, index = 1) {
  const startTime = Date.now();
  const topic = pickTopic(topicOverride);

  console.log(`\n🚀 ─────────────────────────────────────────────`);
  console.log(`🎬 VIDEO ${index} | Starting pipeline`);
  console.log(`📌 Topic: "${topic}"`);
  console.log(`🕐 Time: ${new Date().toISOString()}`);
  console.log('─────────────────────────────────────────────\n');

  let script, voicePath, rawVideoPath, finalVideoPath, youtubeId, instagramId;

  try {
    // ── Step 1: Generate Script ─────────────────────────────────────────────
    console.log('\n[ STEP 1 / 8 ] 📝 Script Generation');
    script = await generateScript(topic);

    // ── Step 2: Generate Voiceover ──────────────────────────────────────────
    console.log('\n[ STEP 2 / 8 ] 🎙️  Voice Generation');
    voicePath = await generateVoice(script.narration);

    // ── Step 3: Fetch all 8 stock clips from Pexels in parallel ───────────
    console.log('\n[ STEP 3 / 8 ] 🎬 Video Fetch (Pexels) — 10 clips in parallel');
    const clipPaths = await Promise.all(
      script.visualPrompts.map((prompt, i) => {
        const clipPath = path.join(__dirname, 'output', `clip_${index}_${i + 1}.mp4`);
        return fetchPexelsVideo(prompt, i + 1, clipPath);
      })
    );

    // ── Step 4: Concatenate clips ───────────────────────────────────────────
    console.log('\n[ STEP 4 / 8 ] 🔗 Concatenating clips');
    rawVideoPath = path.join(__dirname, 'output', `raw_video_${index}.mp4`);
    await concatenateClips(clipPaths, rawVideoPath);
    console.log('   ✅ Clips concatenated — video ready');

    // ── Step 5: Merge Video + Audio ─────────────────────────────────────────
    console.log('\n[ STEP 5 / 8 ] 🎞️  Merge Media');
    const finalName = path.join(__dirname, 'output', `final_${index}.mp4`);
    finalVideoPath = await mergeMedia(rawVideoPath, voicePath, finalName, {
      title: script.title,
      hook: script.hook,
    });

    // ── Step 6: Upload to YouTube (Science & Technology category) ──────────
    console.log('\n[ STEP 6 / 8 ] 📺 YouTube Shorts Upload');
    if (!process.env.YT_CLIENT_ID || !process.env.YT_REFRESH_TOKEN) {
      console.warn('   ⚠️  YT credentials not set — skipping');
      youtubeId = 'SKIPPED';
    } else {
      const shortsTitle = `${script.title} #Shorts`;
      const ytDescription =
        `${script.description}\n\n` +
        `${script.hashtags.map((t) => `#${t}`).join(' ')} #Shorts #Short #YouTubeShorts #Tech #Programming #CodeExplained`;
      const ytTags = [...script.hashtags, 'Shorts', 'Short', 'YouTubeShorts', 'tech', 'programming', 'coding'];
      try {
        youtubeId = await uploadToYouTube({
          filePath: finalVideoPath,
          title: shortsTitle,
          description: ytDescription,
          tags: ytTags,
        });
      } catch (err) {
        if (isQuotaError(err)) {
          console.warn('   ⏳ YouTube quota reached — video queued for next run');
          addToQueue({ filePath: finalVideoPath, title: shortsTitle, description: ytDescription, tags: ytTags, topic });
          youtubeId = 'QUEUED';
        } else {
          throw err;
        }
      }
    }

    // ── Step 7: Instagram ──────────────────────────────────────────────────
    console.log('\n[ STEP 7 / 8 ] 📸 Instagram — skipped (setup pending)');
    instagramId = 'SKIPPED';

    // ── Step 8: Notify ─────────────────────────────────────────────────────
    console.log('\n[ STEP 8 / 8 ] 📱 WhatsApp Notification');
    const elapsed = ((Date.now() - startTime) / 1000 / 60).toFixed(1);
    const ytLine = youtubeId === 'QUEUED'
      ? 'YouTube: queued — will upload next run'
      : youtubeId === 'SKIPPED'
      ? 'YouTube: skipped (no credentials)'
      : `YouTube: https://youtu.be/${youtubeId}`;
    const successMsg =
      `✅ Tech Video ${index} SUCCESS\n` +
      `Topic: ${topic}\n` +
      `${ytLine}\n` +
      `Time: ${elapsed} min`;

    console.log(`\n🎉 ─────────────────────────────────────────────`);
    console.log(successMsg);
    console.log('─────────────────────────────────────────────\n');

    await notifyWhatsApp(successMsg);
    return { success: true, topic, youtubeId };
  } catch (err) {
    const failMsg = `❌ Tech Video ${index} FAILED\nTopic: ${topic}\nError: ${err.message}`;
    console.error(`\n❌ Pipeline failed:\n`, err.message);
    await notifyWhatsApp(failMsg);
    return { success: false, topic, error: err.message };
  }
}

async function runBatch(count, topicOverride) {
  console.log(`\n🎯 Starting batch: ${count} video(s)\n`);
  await drainQueue();
  const results = [];

  for (let i = 1; i <= count; i++) {
    const result = await runPipeline(count === 1 ? topicOverride : null, i);
    results.push(result);

    if (i < count) {
      console.log(`\n⏳ Cooldown 10s before next video...\n`);
      await new Promise((r) => setTimeout(r, 10000));
    }
  }

  const ok = results.filter((r) => r.success).length;
  console.log(`\n📊 Batch complete: ${ok}/${count} succeeded`);
  results.forEach((r, i) => {
    const icon = r.success ? '✅' : '❌';
    const detail = r.success
      ? (r.youtubeId === 'QUEUED' ? 'queued for next run' : r.youtubeId === 'SKIPPED' ? 'upload skipped' : `https://youtu.be/${r.youtubeId}`)
      : r.error;
    console.log(`   ${icon} Video ${i + 1}: ${r.topic} — ${detail}`);
  });

  if (ok < count) process.exit(1);
}

// ─── Entry Point ──────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const runOnce = args.includes('--run-once');

const topicFlagIdx = args.indexOf('--topic');
const topicArg = topicFlagIdx !== -1 ? args[topicFlagIdx + 1] : null;

const countFlagIdx = args.indexOf('--count');
const countArg = countFlagIdx !== -1 ? parseInt(args[countFlagIdx + 1], 10) : 1;

if (runOnce || countArg > 1) {
  console.log(`⚡ Run mode: ${countArg} video(s)`);
  runBatch(countArg, topicArg);
} else {
  // 11:00 AM IST daily (offset from the main bot's 10:00 AM to avoid overlapping API calls)
  const CRON_SCHEDULE = '30 5 * * *';
  console.log(`⏰ Scheduler started — daily at 11:00 AM IST (cron: "${CRON_SCHEDULE}")`);
  cron.schedule(CRON_SCHEDULE, () => runBatch(1));
}
