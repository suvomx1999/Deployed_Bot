require('dotenv').config();

const { Client, RemoteAuth } = require('whatsapp-web.js');
const { MongoStore } = require('wwebjs-mongo');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const { handleMessage } = require('./handlers/messageHandler');
const { logger } = require('./utils/logger');

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  logger.error('MONGODB_URI is required. Set it in .env or environment variables.');
  process.exit(1);
}

let client;

async function start() {
  try {
    logger.info('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    logger.info('MongoDB connected successfully');

    const store = new MongoStore({ mongoose });

    client = new Client({
      authStrategy: new RemoteAuth({
        store,
        backupSyncIntervalMs: 300000
      }),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          '--disable-gpu'
        ]
      }
    });

    client.on('qr', async (qr) => {
      logger.info('QR Code received. Scan to authenticate.');
      try {
        const dataUrl = await QRCode.toDataURL(qr);
        console.log('\n========================================');
        console.log('SCAN THIS QR CODE WITH WHATSAPP:');
        console.log('========================================');
        console.log('Open Render logs, copy the data URL below,');
        console.log('paste in your browser address bar, and scan.');
        console.log('========================================\n');
        console.log(dataUrl);
        console.log('\n========================================\n');

        // Also generate terminal-friendly QR
        const terminalQR = await QRCode.toString(qr, { type: 'terminal', small: true });
        console.log(terminalQR);
      } catch (err) {
        logger.error(`QR generation error: ${err.message}`);
        console.log('Raw QR data:', qr);
      }
    });

    client.on('remote_session_saved', () => {
      logger.info('Session saved to MongoDB — no re-scan needed on restart');
    });

    client.on('ready', () => {
      logger.info(`Bot is live! Logged in as: ${client.info.wid.user}`);
      logger.info(`Bot name: ${process.env.BOT_NAME || 'WhatsAppBot'}`);
    });

    client.on('authenticated', () => {
      logger.info('WhatsApp authenticated successfully');
    });

    client.on('auth_failure', (error) => {
      logger.error(`Authentication failed: ${error}`);
    });

    client.on('message', async (msg) => {
      await handleMessage(msg, client);
    });

    client.on('disconnected', (reason) => {
      logger.warn(`WhatsApp disconnected: ${reason}`);
      logger.info('Attempting to reconnect in 5 seconds...');
      setTimeout(() => {
        client.initialize().catch(err => {
          logger.error(`Reconnection failed: ${err.message}`);
        });
      }, 5000);
    });

    logger.info('Initializing WhatsApp client...');
    await client.initialize();
  } catch (error) {
    logger.error(`Startup error: ${error.message}`);

    if (error.message.includes('ECONNREFUSED') || error.message.includes('MongoServerError')) {
      logger.info('MongoDB connection failed. Retrying in 10 seconds...');
      setTimeout(start, 10000);
    } else {
      process.exit(1);
    }
  }
}

async function shutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);
  try {
    if (client) {
      await client.destroy();
      logger.info('WhatsApp client destroyed');
    }
    await mongoose.connection.close();
    logger.info('MongoDB connection closed');
  } catch (err) {
    logger.error(`Shutdown error: ${err.message}`);
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  logger.error(`Unhandled rejection: ${reason}`);
});

start();
