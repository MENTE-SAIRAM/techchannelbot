require('dotenv').config();
const cloudinary = require('cloudinary').v2;
const path = require('path');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET,
});

async function uploadToCloudinary(filePath) {
  console.log('☁️  Uploading video to Cloudinary...');

  const filename = path.basename(filePath, path.extname(filePath));
  const publicId = `tech-video-bot/${filename}-${Date.now()}`;

  const result = await cloudinary.uploader.upload(filePath, {
    resource_type: 'video',
    public_id: publicId,
    overwrite: true,
    access_mode: 'public',
  });

  const url = result.secure_url;
  console.log(`✅ Cloudinary upload complete: ${url}`);
  return url;
}

module.exports = { uploadToCloudinary };
