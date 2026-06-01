# WhatsApp Bot

Production-ready WhatsApp bot built with **whatsapp-web.js**, designed for free deployment on **Render.com** as a Background Worker.

## Features

- **FAQ Auto-Responder** — keyword-matched replies for common questions
- **Menu/Command Navigation** — interactive numbered menu + `!commands`
- **Sticker Creation** — convert images, GIFs, and short videos to WhatsApp stickers
- **YouTube Search** — search videos via YouTube Data API v3
- **YouTube Download** — download and send videos using yt-dlp
- **Session Persistence** — RemoteAuth with MongoDB Atlas (survives restarts/redeploys)

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js 20 LTS |
| WhatsApp | whatsapp-web.js |
| Session Store | wwebjs-mongo + MongoDB Atlas (free) |
| YouTube Search | YouTube Data API v3 |
| Video Download | yt-dlp |
| Stickers | sharp + fluent-ffmpeg |
| Logging | Winston |
| Deployment | Render.com Background Worker (free) |

## Why Background Worker (Not Web Service)?

- Web Services on Render free tier **spin down after 15 min inactivity** — kills the WhatsApp session
- Background Workers **run continuously 24/7** on free tier
- No HTTP port needed; the bot runs as a persistent Node.js process

---

## Deployment Guide

### Step 1: MongoDB Atlas Setup

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) → Create free cluster (M0 Free, 512MB)
2. Create a database user with read/write permissions
3. Whitelist all IPs: `0.0.0.0/0` (required for Render's dynamic IPs)
4. Copy the connection string — you'll set it as `MONGODB_URI`

### Step 2: YouTube API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project → Enable **YouTube Data API v3**
3. Create an API Key (no restrictions needed for server-side use)
4. Copy the key — you'll set it as `YOUTUBE_API_KEY`

### Step 3: Deploy to Render

1. Push this code to a GitHub repository (public or private)
2. Go to [render.com](https://render.com) → **New** → **Background Worker**
3. Connect your GitHub repo
4. Set the environment variables in the Render dashboard:
   - `MONGODB_URI` — your MongoDB Atlas connection string
   - `YOUTUBE_API_KEY` — your Google API key
   - `BOT_NAME` — your bot's display name
   - `BOT_OWNER` — your WhatsApp number (e.g., +91XXXXXXXXXX)
   - `MAX_VIDEO_DURATION_MINUTES` — max video length to download (default: 10)
5. Build command: `npm install && pip install yt-dlp`
6. Start command: `node src/index.js`
7. Deploy and wait for build to complete

### Step 4: Scan QR Code (First Time Only)

1. Open Render → your service → **Logs** tab
2. Wait for the line: `SCAN THIS QR: data:image/png;base64,...`
3. Copy the entire data URL → paste in browser address bar → hit Enter
4. Browser displays QR image → scan with WhatsApp (**Linked Devices** → **Link a Device**)
5. Wait for `Session saved to MongoDB` in logs
6. Done — session persists across restarts, no re-scan needed

### Step 5: Test the Bot

Send these messages to your bot's WhatsApp number:

| Message | Expected Response |
|---------|------------------|
| `!ping` | 🏓 Pong! |
| `!menu` | Interactive menu |
| `hello` | FAQ greeting |
| `!yt lofi music` | YouTube search results |
| `!ytdl https://youtu.be/xxxxx` | Video download (< 10 min) |
| Send image + `!sticker` | Sticker reply |

---

## Local Development

```bash
# Clone the repo
git clone <your-repo-url>
cd whatsapp-bot

# Install dependencies
npm install

# Copy env file and fill in your values
cp .env.example .env

# Run in development mode
npm run dev
```

For local development, the QR code displays directly in your terminal.

---

## Commands

| Command | Description |
|---------|-------------|
| `!menu` | Show bot menu |
| `!help` | List all commands |
| `!ping` | Check if bot is alive |
| `!yt <query>` | Search YouTube |
| `!ytdl <url>` | Download YouTube video |
| `!sticker` | Convert image/GIF to sticker |

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `YOUTUBE_API_KEY` | Yes | YouTube Data API v3 key |
| `BOT_NAME` | No | Bot display name (default: MyWhatsAppBot) |
| `BOT_OWNER` | No | Owner's WhatsApp number |
| `MAX_VIDEO_DURATION_MINUTES` | No | Max video download length (default: 10) |

---

## Render Free Tier Notes

- **750 hours/month** — enough for 24/7 operation of one service
- Render may restart the service occasionally — RemoteAuth handles automatic reconnection
- **512MB RAM** — avoid downloading videos > 50MB simultaneously
- Video files stored in `/tmp/` (ephemeral filesystem, cleared on restart)
- yt-dlp installed via pip in the build command
- Chromium available at `/usr/bin/chromium-browser` on Render's Linux environment

---

## Project Structure

```
whatsapp-bot/
├── src/
│   ├── index.js              # Entry point, client setup, RemoteAuth
│   ├── handlers/
│   │   ├── messageHandler.js # Message routing
│   │   ├── menuHandler.js    # Menu display + shortcuts
│   │   ├── faqHandler.js     # FAQ keyword matching
│   │   ├── stickerHandler.js # Image/GIF → sticker
│   │   └── youtubeHandler.js # YouTube search + download
│   ├── utils/
│   │   ├── logger.js         # Winston logger config
│   │   └── helpers.js        # Utility functions
│   └── config/
│       └── faqs.js           # FAQ triggers + responses
├── .env.example
├── .gitignore
├── render.yaml               # Render IaC config
├── package.json
└── README.md
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| QR not appearing | Check Render logs; ensure MongoDB is connected first |
| Session lost after redeploy | Verify `MONGODB_URI` is correct and MongoDB Atlas is accessible |
| yt-dlp not found | Ensure `pip install yt-dlp` is in the build command |
| Chromium crash | Check RAM usage; reduce concurrent downloads |
| YouTube quota exceeded | Wait 24h or create a new API key on a different project |
| Video too large | Reduce `MAX_VIDEO_DURATION_MINUTES` or advise user to pick shorter videos |

## License

MIT
