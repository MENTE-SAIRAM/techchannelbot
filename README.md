# Tech Channel Bot

An automated pipeline that generates, renders, and uploads short-form tech education videos to YouTube every day — fully hands-free.

---

## What It Does

1. **Picks a unique topic** from a library of 190+ computer science and programming subjects (persists used topics across runs so nothing repeats until the full cycle is complete)
2. **Generates a script** via Groq (LLaMA 3.3 70B) — title, hook, narration, and visual prompts
3. **Creates a voiceover** with ElevenLabs TTS (~70 seconds of natural speech)
4. **Fetches 10 stock video clips** from Pexels in parallel (randomised page + random pick per query)
5. **Concatenates and merges** clips with audio using FFmpeg
6. **Burns text overlays** onto the video — hook (yellow, top, first 6 seconds) and title (white, bottom, persistent)
7. **Uploads to YouTube Shorts** with auto-generated title, description, and hashtags
8. **Queues failed uploads** — if the daily YouTube quota is exceeded, the upload is saved to `output/upload_queue.json` and retried automatically on the next run
9. **Notifies via WhatsApp** (optional, via CallMeBot)

---

## Tech Stack

| Layer | Tool |
|---|---|
| Script generation | Groq API (LLaMA 3.3 70B) |
| Text-to-speech | ElevenLabs |
| Stock footage | Pexels API |
| Video processing | FFmpeg (ffmpeg-full with libfreetype) |
| YouTube upload | YouTube Data API v3 (OAuth2) |
| Scheduler | node-cron |

---

## Project Structure

```
techvideobot/
├── index.js                  # Main pipeline + scheduler + queue
├── scripts/
│   ├── generateScript.js     # Groq script generation
│   ├── generateVoice.js      # ElevenLabs TTS
│   ├── generateVideo.js      # Pexels clip fetch
│   ├── mergeMedia.js         # FFmpeg concat + merge + text overlay
│   ├── youtube.js            # YouTube Data API upload
│   ├── cloudinary.js         # Cloudinary upload (for Instagram)
│   ├── instagram.js          # Instagram Graph API
│   ├── notify.js             # WhatsApp notification
│   └── getYouTubeToken.js    # One-time OAuth2 helper
├── .env.example              # Environment variable template
├── package.json
└── README.md
```

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Install FFmpeg with drawtext support

```bash
brew install ffmpeg-full
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in your keys:

```bash
cp .env.example .env
```

| Variable | Where to get it |
|---|---|
| `GROQ_API_KEY` | [console.groq.com](https://console.groq.com) |
| `ELEVENLABS_API_KEY` | [elevenlabs.io](https://elevenlabs.io) |
| `PEXELS_API_KEY` | [pexels.com/api](https://www.pexels.com/api) |
| `YT_CLIENT_ID` | Google Cloud Console → OAuth2 credentials |
| `YT_CLIENT_SECRET` | Google Cloud Console → OAuth2 credentials |
| `YT_REFRESH_TOKEN` | Run the token helper (see below) |
| `CLOUDINARY_*` | [cloudinary.com](https://cloudinary.com) (optional) |
| `IG_USER_ID` / `IG_ACCESS_TOKEN` | Meta Developer Portal (optional) |
| `WA_PHONE` / `WA_API_KEY` | [callmebot.com](https://callmebot.com) (optional) |

### 4. Get your YouTube refresh token

Run the one-time OAuth helper. It opens your browser automatically and saves the token to `.env`:

```bash
node scripts/getYouTubeToken.js
```

> **Note:** Make sure `http://localhost:3000/callback` is added as an authorised redirect URI in your Google Cloud Console OAuth2 credentials.

---

## Running

### Run once (generate + upload 1 video now)

```bash
npm run dev
# or
node index.js --run-once
```

### Run a batch

```bash
node index.js --run-once --count 3
```

### Run on a specific topic

```bash
node index.js --run-once --topic "How DNS actually works"
```

### Start the daily scheduler (11:00 AM IST)

```bash
npm start
```

---

## Upload Queue

When the YouTube daily quota is exceeded (default: 6 uploads/day), the bot automatically saves the video metadata to `output/upload_queue.json` instead of failing. On the next run, queued videos are uploaded first before a new video is generated.

To request a higher quota: [Google Cloud Console → Quotas](https://console.cloud.google.com/iam-admin/quotas)

---

## Topics

The bot covers 190+ topics across:

- How the Internet Works
- Backend Development
- Databases
- Programming Concepts
- Algorithms & Data Structures
- System Design
- DevOps & Cloud
- Security
- Frontend & Web
- AI & Machine Learning
- Operating Systems
- Networking
- Version Control
- Programming Languages
- Tools & Productivity

Topics are tracked in `output/used_topics.json` and never repeated until the full library has been exhausted.

---

## License

MIT
