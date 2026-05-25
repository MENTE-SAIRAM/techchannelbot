require('dotenv').config();
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const OUTPUT_DIR = path.join(__dirname, '..', 'output');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'final.mp4');
// ffmpeg-full has libfreetype (drawtext); regular brew ffmpeg does not
const FFMPEG = '/opt/homebrew/Cellar/ffmpeg-full/8.1.1/bin/ffmpeg';
const FONT = '/System/Library/Fonts/HelveticaNeue.ttc';

// Escape text for FFmpeg drawtext
function esc(text) {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "’")   // curly apostrophe avoids FFmpeg quoting hell
    .replace(/:/g, '\\:')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/,/g, '\\,')
    .replace(/"/g, '\\"');
}

// Soft-wrap text at maxChars, returns lines joined by \n
function wrap(text, maxChars) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur ? cur + ' ' + w : w).length <= maxChars) {
      cur = cur ? cur + ' ' + w : w;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.join('\n');
}

function buildDrawtext({ text, fontSize, y, color = 'white', startSec, endSec }) {
  const escaped = esc(text);
  const enable = startSec !== undefined ? `enable='between(t,${startSec},${endSec})'` : '';
  return (
    `drawtext=fontfile='${FONT}':` +
    `text='${escaped}':` +
    `fontsize=${fontSize}:` +
    `fontcolor=${color}:` +
    `x=(w-text_w)/2:` +
    `y=${y}:` +
    `line_spacing=8:` +
    `box=1:boxcolor=black@0.55:boxborderw=18` +
    (enable ? `:${enable}` : '')
  );
}

function mergeMedia(videoPath, audioPath, outputPath = OUTPUT_FILE, overlays = {}) {
  return new Promise((resolve, reject) => {
    console.log('🎞️  Merging video + audio with FFmpeg...');

    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    const filters = [];

    if (overlays.hook) {
      filters.push(buildDrawtext({
        text: wrap(overlays.hook, 32),
        fontSize: 46,
        y: 130,
        color: 'yellow',
        startSec: 0,
        endSec: 6,
      }));
    }

    if (overlays.title) {
      filters.push(buildDrawtext({
        text: wrap(overlays.title, 30),
        fontSize: 50,
        y: 'h-220',
        color: 'white',
      }));
    }

    const vfFlag = filters.length > 0 ? `-vf "${filters.join(',')}"` : '';

    const cmd = [
      `"${FFMPEG}" -y`,
      `-stream_loop -1 -i "${videoPath}"`,
      `-i "${audioPath}"`,
      '-t 90',
      '-shortest',
      vfFlag,
      '-c:v libx264',
      '-preset ultrafast',
      '-crf 23',
      '-c:a aac',
      '-movflags +faststart',
      `"${outputPath}"`,
    ].filter(Boolean).join(' ');

    console.log(`   Running FFmpeg merge + text overlay...`);

    exec(cmd, (err, _stdout, stderr) => {
      if (err) {
        console.error('FFmpeg stderr:', stderr);
        return reject(new Error(`FFmpeg failed: ${err.message}`));
      }
      console.log(`✅ Merged video saved to: ${outputPath}`);
      resolve(outputPath);
    });
  });
}

function concatenateClips(clipPaths, outputPath) {
  return new Promise((resolve, reject) => {
    if (clipPaths.length === 0) return reject(new Error('No clips to concatenate'));

    if (clipPaths.length === 1) {
      fs.copyFileSync(clipPaths[0], outputPath);
      console.log(`✅ Single clip copied to: ${outputPath}`);
      return resolve(outputPath);
    }

    console.log(`🔗 Concatenating ${clipPaths.length} clips...`);

    const inputs = clipPaths.map((p) => `-i "${p}"`).join(' ');

    const scaleParts = clipPaths
      .map(
        (_, i) =>
          `[${i}:v]scale=1080:1920:force_original_aspect_ratio=decrease,` +
          `pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30[v${i}]`
      )
      .join(';');

    const concatInputs = clipPaths.map((_, i) => `[v${i}]`).join('');
    const filterComplex =
      `${scaleParts};` +
      `${concatInputs}concat=n=${clipPaths.length}:v=1:a=0[outv]`;

    const cmd = [
      `"${FFMPEG}" -y`,
      inputs,
      `-filter_complex "${filterComplex}"`,
      '-map "[outv]"',
      '-c:v libx264',
      '-preset ultrafast',
      '-crf 23',
      `"${outputPath}"`,
    ].join(' ');

    console.log(`   Running concat: ${clipPaths.length} clips → ${outputPath}`);

    exec(cmd, (err, _stdout, stderr) => {
      if (err) {
        console.error('FFmpeg concat stderr:', stderr);
        return reject(new Error(`FFmpeg concat failed: ${err.message}`));
      }
      console.log(`✅ Concatenated video saved to: ${outputPath}`);
      resolve(outputPath);
    });
  });
}

module.exports = { mergeMedia, concatenateClips };
