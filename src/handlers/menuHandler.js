const { logger } = require('../utils/logger');

async function showMenu(msg) {
  try {
    const menu = `
╔══════════════════════════╗
║      🤖  *BOT MENU*       ║
╠══════════════════════════╣
║                          ║
║  1️⃣  ❓ FAQ Help          ║
║  2️⃣  🔍 Search YouTube   ║
║  3️⃣  ⬇️  Download Video   ║
║  4️⃣  🖼️  Make Sticker    ║
║  5️⃣  🏓 Ping Test        ║
║                          ║
╚══════════════════════════╝

📌 *Commands:*
• *!help* — Show all commands
• *!yt <query>* — Search YouTube
• *!ytdl <url>* — Download video
• *!sticker* — Make a sticker
• *!ping* — Check bot status

_Send a number (1-5) or use commands above_`;

    await msg.reply(menu);
  } catch (error) {
    logger.error(`Menu handler error: ${error.message}`);
    await msg.reply('❌ Error showing menu. Try again.');
  }
}

function isMenuShortcut(body) {
  return ['1', '2', '3', '4', '5'].includes(body.trim());
}

function getShortcutCommand(body) {
  const map = {
    '1': '!help',
    '2': '!yt',
    '3': '!ytdl',
    '4': '!sticker',
    '5': '!ping'
  };
  return map[body.trim()] || null;
}

module.exports = { showMenu, isMenuShortcut, getShortcutCommand };
