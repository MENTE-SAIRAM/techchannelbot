require('dotenv').config();
const { google } = require('googleapis');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = 3000;
const REDIRECT_URI = `http://localhost:${PORT}/callback`;

const oauth2Client = new google.auth.OAuth2(
  process.env.YT_CLIENT_ID,
  process.env.YT_CLIENT_SECRET,
  REDIRECT_URI
);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: ['https://www.googleapis.com/auth/youtube.upload'],
  prompt: 'consent',
});

console.log('\n──────────────────────────────────────────────────');
console.log('  YouTube OAuth2 — Get Refresh Token');
console.log('──────────────────────────────────────────────────');
console.log('\nOpening browser for Google sign-in...');
console.log('If it does not open, visit:\n');
console.log(authUrl);
console.log('\nWaiting for Google callback on http://localhost:3000 ...\n');

// Open the URL in the default browser
exec(`open "${authUrl}"`);

const server = http.createServer(async (req, res) => {
  if (!req.url.startsWith('/callback')) return;

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');

  if (error) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<h2>❌ Authorization denied. Close this tab and try again.</h2>');
    console.error('❌ Authorization denied:', error);
    server.close();
    process.exit(1);
  }

  if (!code) {
    res.writeHead(400, { 'Content-Type': 'text/html' });
    res.end('<h2>No code received.</h2>');
    server.close();
    return;
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    const refreshToken = tokens.refresh_token;

    if (!refreshToken) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<h2>⚠️ No refresh token returned. Revoke access at myaccount.google.com/permissions and try again.</h2>');
      console.error('❌ No refresh_token in response. Revoke at https://myaccount.google.com/permissions and retry.');
      server.close();
      process.exit(1);
    }

    // Save to .env
    const envPath = path.join(__dirname, '..', '.env');
    let envContent = fs.readFileSync(envPath, 'utf8');
    envContent = envContent.replace(/^YT_REFRESH_TOKEN=.*$/m, `YT_REFRESH_TOKEN=${refreshToken}`);
    fs.writeFileSync(envPath, envContent, 'utf8');

    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<h2>✅ Success! Refresh token saved. You can close this tab.</h2>');

    console.log('✅ Refresh token saved to .env!');
    console.log(`   YT_REFRESH_TOKEN=${refreshToken}\n`);
    server.close();
    process.exit(0);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/html' });
    res.end(`<h2>❌ Error: ${err.message}</h2>`);
    console.error('❌ Token exchange failed:', err.message);
    server.close();
    process.exit(1);
  }
});

server.listen(PORT, () => {
  console.log(`Listening on http://localhost:${PORT} ...`);
});
