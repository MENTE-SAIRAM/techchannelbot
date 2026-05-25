require('dotenv').config();
const { google } = require('googleapis');
const fs = require('fs');

async function uploadToYouTube({ filePath, title, description, tags }) {
  console.log('📺 Uploading video to YouTube...');

  const oauth2Client = new google.auth.OAuth2(
    process.env.YT_CLIENT_ID,
    process.env.YT_CLIENT_SECRET,
    'http://localhost:3000/callback'
  );

  oauth2Client.setCredentials({ refresh_token: process.env.YT_REFRESH_TOKEN });

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

  const fileSize = fs.statSync(filePath).size;
  console.log(`   File size: ${(fileSize / 1024 / 1024).toFixed(2)} MB`);

  try {
    const res = await youtube.videos.insert({
      part: ['snippet', 'status'],
      requestBody: {
        snippet: {
          title,
          description,
          tags,
          categoryId: '28',
          defaultLanguage: 'en',
        },
        status: {
          privacyStatus: 'public',
          selfDeclaredMadeForKids: false,
        },
      },
      media: {
        body: fs.createReadStream(filePath),
      },
    });

    const videoId = res.data.id;
    console.log(`✅ YouTube upload complete: https://youtu.be/${videoId}`);
    return videoId;
  } catch (err) {
    const detail = err.response?.data?.error;
    if (detail) {
      console.error('YouTube API error:', JSON.stringify(detail, null, 2));
      throw new Error(`YouTube API: ${detail.code} ${detail.message}`);
    }
    throw err;
  }
}

module.exports = { uploadToYouTube };
