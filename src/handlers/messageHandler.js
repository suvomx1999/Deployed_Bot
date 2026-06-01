const { showMenu, isMenuShortcut, getShortcutCommand } = require('./menuHandler');
const { match } = require('./faqHandler');
const { createSticker } = require('./stickerHandler');
const { searchYouTube, downloadVideo } = require('./youtubeHandler');
const { logger } = require('../utils/logger');

async function handleMessage(msg, client) {
  try {
    if (msg.fromMe || msg.isStatus) return;

    const body = msg.body ? msg.body.trim() : '';
    if (!body && !msg.hasMedia) return;

    logger.debug(`Message from ${msg.from}: ${body.substring(0, 50)}`);

    // Handle menu number shortcuts
    if (isMenuShortcut(body)) {
      const command = getShortcutCommand(body);
      if (command === '!help') {
        await match({ ...msg, body: 'help' });
      } else if (command === '!yt') {
        await msg.reply('🔍 *Usage:* !yt <search query>\n*Example:* !yt lofi hip hop beats');
      } else if (command === '!ytdl') {
        await msg.reply('⬇️ *Usage:* !ytdl <youtube url>\n*Example:* !ytdl https://youtu.be/dQw4w9WgXcQ');
      } else if (command === '!sticker') {
        await msg.reply('🖼️ Send an image/GIF with *!sticker* as caption to create a sticker.');
      } else if (command === '!ping') {
        await msg.reply('🏓 Pong!');
      }
      return;
    }

    // Handle commands (starts with !)
    if (body.startsWith('!')) {
      const args = body.split(/\s+/);
      const command = args[0].toLowerCase();
      const params = args.slice(1).join(' ');

      switch (command) {
        case '!menu':
          await showMenu(msg);
          break;

        case '!sticker':
        case '!s':
          await createSticker(msg, client);
          break;

        case '!yt':
        case '!youtube':
          await searchYouTube(msg, params);
          break;

        case '!ytdl':
        case '!download':
          await downloadVideo(msg, params, client);
          break;

        case '!help':
          await match({ ...msg, body: 'help' });
          break;

        case '!ping':
          await msg.reply('🏓 Pong!');
          break;

        default:
          await msg.reply(`❓ Unknown command: *${command}*\nType *!menu* to see available commands.`);
      }
      return;
    }

    // Sticker from captionless media with reply
    if (msg.hasMedia && !body) {
      // Don't auto-convert, user must use !sticker
      return;
    }

    // FAQ fallback for non-command messages
    await match(msg);
  } catch (error) {
    logger.error(`Message handler error: ${error.message}`);
  }
}

module.exports = { handleMessage };
