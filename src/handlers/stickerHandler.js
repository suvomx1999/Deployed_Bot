const sharp = require('sharp');
const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
const path = require('path');
const { MessageMedia } = require('whatsapp-web.js');
const { logger } = require('../utils/logger');
const { cleanTempFile, getTempDir } = require('../utils/helpers');

const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const SUPPORTED_ANIMATED_TYPES = ['image/gif', 'video/mp4'];
const ALL_SUPPORTED = [...SUPPORTED_IMAGE_TYPES, ...SUPPORTED_ANIMATED_TYPES];

async function createSticker(msg, client) {
  try {
    let media;

    if (msg.hasMedia) {
      media = await msg.downloadMedia();
    } else if (msg.hasQuotedMsg) {
      const quoted = await msg.getQuotedMessage();
      if (quoted.hasMedia) {
        media = await quoted.downloadMedia();
      }
    }

    if (!media) {
      await msg.reply(
        `🖼️ *How to make a sticker:*\n\n` +
        `• Send an image/GIF with *!sticker* as caption\n` +
        `• Or reply to an image/GIF with *!sticker*\n\n` +
        `Supported: JPG, PNG, WebP, GIF, MP4`
      );
      return;
    }

    if (!ALL_SUPPORTED.includes(media.mimetype)) {
      await msg.reply(`❌ Unsupported format: ${media.mimetype}\n\nSupported: JPG, PNG, WebP, GIF, MP4`);
      return;
    }

    await msg.reply('⏳ Creating your sticker...');

    let stickerBase64;

    if (SUPPORTED_IMAGE_TYPES.includes(media.mimetype)) {
      stickerBase64 = await convertImageToWebp(media);
    } else {
      stickerBase64 = await convertAnimatedToWebp(media);
    }

    if (!stickerBase64) {
      await msg.reply('❌ Failed to create sticker. Try a different image.');
      return;
    }

    const stickerMedia = new MessageMedia('image/webp', stickerBase64);
    await client.sendMessage(msg.from, stickerMedia, {
      sendMediaAsSticker: true,
      stickerName: process.env.BOT_NAME || 'WhatsAppBot',
      stickerAuthor: 'Made by Bot'
    });

    logger.info(`Sticker created for ${msg.from}`);
  } catch (error) {
    logger.error(`Sticker handler error: ${error.message}`);
    await msg.reply('❌ Failed to create sticker. Please try again.');
  }
}

async function convertImageToWebp(media) {
  try {
    const inputBuffer = Buffer.from(media.data, 'base64');
    const webpBuffer = await sharp(inputBuffer)
      .resize(512, 512, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .webp({ quality: 80 })
      .toBuffer();

    return webpBuffer.toString('base64');
  } catch (error) {
    logger.error(`Image conversion error: ${error.message}`);
    return null;
  }
}

async function convertAnimatedToWebp(media) {
  const tmpDir = getTempDir();
  const inputExt = media.mimetype === 'image/gif' ? 'gif' : 'mp4';
  const inputPath = path.join(tmpDir, `input_${Date.now()}.${inputExt}`);
  const outputPath = path.join(tmpDir, `sticker_${Date.now()}.webp`);

  try {
    fs.writeFileSync(inputPath, Buffer.from(media.data, 'base64'));

    await new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .inputOptions(['-t', '10'])
        .outputOptions([
          '-vcodec', 'libwebp',
          '-vf', 'scale=512:512:force_original_aspect_ratio=decrease,fps=15,pad=512:512:-1:-1:color=0x00000000',
          '-loop', '0',
          '-preset', 'default',
          '-an',
          '-vsync', '0',
          '-q:v', '30'
        ])
        .output(outputPath)
        .on('end', resolve)
        .on('error', reject)
        .run();
    });

    const webpBuffer = fs.readFileSync(outputPath);
    return webpBuffer.toString('base64');
  } catch (error) {
    logger.error(`Animated conversion error: ${error.message}`);
    return null;
  } finally {
    cleanTempFile(inputPath);
    cleanTempFile(outputPath);
  }
}

module.exports = { createSticker };
