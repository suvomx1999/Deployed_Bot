const { faqs } = require('../config/faqs');
const { logger } = require('../utils/logger');

async function match(msg) {
  try {
    const body = msg.body.toLowerCase().trim();

    for (const faq of faqs) {
      const triggered = faq.triggers.some(trigger => body.includes(trigger));
      if (!triggered) continue;

      // Dynamic handler for time/date
      if (faq.response === null && faq.triggers.includes('time')) {
        const now = new Date().toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        await msg.reply(`🕐 *Current Time (IST):*\n${now}`);
        return true;
      }

      if (faq.response) {
        await msg.reply(faq.response);
        return true;
      }
    }

    await msg.reply("🤔 Didn't catch that. Type *!menu* for options.");
    return false;
  } catch (error) {
    logger.error(`FAQ handler error: ${error.message}`);
    await msg.reply('❌ Something went wrong. Try *!menu* for help.');
    return false;
  }
}

module.exports = { match };
