const BOT_NAME = process.env.BOT_NAME || 'MyWhatsAppBot';
const BOT_OWNER = process.env.BOT_OWNER || 'Not configured';

const faqs = [
  {
    triggers: ['hello', 'hi', 'hey', 'hola', 'sup'],
    response: `👋 Hey there! I'm *${BOT_NAME}*.\nHow can I help you today?\n\nType *!menu* to see what I can do.`
  },
  {
    triggers: ['help', 'support'],
    response: `📋 *Available Commands:*\n\n• *!menu* — Show bot menu\n• *!sticker* — Convert image/GIF to sticker\n• *!yt <query>* — Search YouTube\n• *!ytdl <url>* — Download YouTube video\n• *!ping* — Check if bot is alive\n• *!help* — Show this message`
  },
  {
    triggers: ['sticker', 'stick'],
    response: `🖼️ *How to make a sticker:*\n\n1. Send an image, GIF, or short video\n2. Add *!sticker* as the caption\n   — OR —\n   Reply to an image with *!sticker*\n\nSupported: JPG, PNG, WebP, GIF, MP4 (< 10s)`
  },
  {
    triggers: ['youtube', 'search', 'yt'],
    response: `🔍 *YouTube Search:*\n\nUse: *!yt <search query>*\nExample: *!yt lofi hip hop beats*\n\nI'll show the top 5 results with links.`
  },
  {
    triggers: ['download', 'ytdl'],
    response: `⬇️ *YouTube Download:*\n\nUse: *!ytdl <youtube url>*\nExample: *!ytdl https://youtu.be/dQw4w9WgXcQ*\n\n⚠️ Max duration: ${process.env.MAX_VIDEO_DURATION_MINUTES || 10} minutes`
  },
  {
    triggers: ['menu', 'commands'],
    response: `Type *!menu* to see the full command menu.`
  },
  {
    triggers: ['who are you', 'what are you', 'bot'],
    response: `🤖 I'm *${BOT_NAME}*, a WhatsApp bot!\n\nI can:\n• Answer FAQs\n• Search YouTube\n• Download videos\n• Make stickers\n\nType *!menu* for all commands.`
  },
  {
    triggers: ['bye', 'goodbye', 'cya', 'see you'],
    response: `👋 Goodbye! Have a great day.\nI'm always here if you need me. Just send a message!`
  },
  {
    triggers: ['github', 'source', 'code'],
    response: `💻 *Source Code:*\nThis bot is open source!\nCheck the repo for setup instructions.`
  },
  {
    triggers: ['time', 'date', 'day'],
    response: null // handled dynamically in faqHandler
  },
  {
    triggers: ['owner', 'admin', 'contact'],
    response: `👤 *Bot Owner:* ${BOT_OWNER}\nFeel free to reach out for support or feedback.`
  },
  {
    triggers: ['ping'],
    response: `🏓 Pong!`
  }
];

module.exports = { faqs };
