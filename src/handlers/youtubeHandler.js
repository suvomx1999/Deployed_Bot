const { google } = require('googleapis');
const YtDlpWrap = require('yt-dlp-wrap').default;
const fs = require('fs');
const path = require('path');
const { MessageMedia } = require('whatsapp-web.js');
const { logger } = require('../utils/logger');
const { isYouTubeUrl, extractVideoId, formatDuration, durationToMinutes, cleanTempFile, getTempDir } = require('../utils/helpers');

const youtube = google.youtube({
  version: 'v3',
  auth: process.env.YOUTUBE_API_KEY
});

const MAX_DURATION = parseInt(process.env.MAX_VIDEO_DURATION_MINUTES || '10');

let ytDlp;

async function getYtDlp() {
  if (ytDlp) return ytDlp;

  const binaryPaths = ['/usr/local/bin/yt-dlp', '/usr/bin/yt-dlp'];
  let binaryPath = null;

  for (const p of binaryPaths) {
    if (fs.existsSync(p)) {
      binaryPath = p;
      break;
    }
  }

  if (!binaryPath) {
    // pip-installed yt-dlp should be in PATH on Render
    const { execSync } = require('child_process');
    try {
      binaryPath = execSync('which yt-dlp').toString().trim();
    } catch {
      const tmpDir = getTempDir();
      binaryPath = path.join(tmpDir, 'yt-dlp');
      logger.info('Downloading yt-dlp binary...');
      await YtDlpWrap.downloadFromGithub(binaryPath);
      logger.info('yt-dlp downloaded successfully');
    }
  }

  ytDlp = new YtDlpWrap(binaryPath);
  return ytDlp;
}

async function searchYouTube(msg, query) {
  try {
    if (!query || query.trim().length === 0) {
      await msg.reply('🔍 *Usage:* !yt <search query>\n*Example:* !yt lofi hip hop beats');
      return;
    }

    if (!process.env.YOUTUBE_API_KEY) {
      await msg.reply('❌ YouTube API key not configured. Contact the bot owner.');
      return;
    }

    await msg.reply(`🔍 Searching for: *${query}*...`);

    const searchResponse = await youtube.search.list({
      part: ['snippet'],
      type: ['video'],
      maxResults: 5,
      q: query
    });

    const videos = searchResponse.data.items;

    if (!videos || videos.length === 0) {
      await msg.reply(`😕 No results found for: *${query}*`);
      return;
    }

    const videoIds = videos.map(v => v.id.videoId).join(',');
    const detailsResponse = await youtube.videos.list({
      part: ['contentDetails', 'statistics'],
      id: [videoIds]
    });

    const details = detailsResponse.data.items;
    const detailsMap = {};
    details.forEach(d => { detailsMap[d.id] = d; });

    let result = `🎬 *Results for: ${query}*\n\n`;

    videos.forEach((video, index) => {
      const title = video.snippet.title;
      const channel = video.snippet.channelTitle;
      const videoId = video.id.videoId;
      const detail = detailsMap[videoId];
      const duration = detail ? formatDuration(detail.contentDetails.duration) : '?';

      result += `*${index + 1}. ${title}*\n`;
      result += `📺 ${channel} • ⏱ ${duration}\n`;
      result += `🔗 https://youtu.be/${videoId}\n\n`;
    });

    result += `➡️ Use *!ytdl <url>* to download a video`;

    await msg.reply(result);
    logger.info(`YouTube search: "${query}" - ${videos.length} results`);
  } catch (error) {
    logger.error(`YouTube search error: ${error.message}`);

    if (error.message.includes('quota')) {
      await msg.reply('⚠️ YouTube API quota exceeded. Try again tomorrow or contact the bot owner.');
    } else {
      await msg.reply('❌ Search failed. Please try again later.');
    }
  }
}

async function downloadVideo(msg, url, client) {
  try {
    if (!url || !isYouTubeUrl(url)) {
      await msg.reply(
        '❌ Invalid YouTube URL.\n\n' +
        '*Usage:* !ytdl <youtube url>\n' +
        '*Example:* !ytdl https://youtu.be/dQw4w9WgXcQ'
      );
      return;
    }

    await msg.reply('⏳ Getting video info...');

    const dlp = await getYtDlp();
    const videoId = extractVideoId(url);
    const tmpDir = getTempDir();

    let videoInfo;
    try {
      const infoJson = await dlp.execPromise([url, '--dump-json', '--no-warnings']);
      videoInfo = JSON.parse(infoJson);
    } catch (infoErr) {
      logger.error(`yt-dlp info error: ${infoErr.message}`);
      await msg.reply('❌ Could not fetch video info. The video may be unavailable or restricted.');
      return;
    }

    const durationSec = videoInfo.duration || 0;
    const durationMin = durationSec / 60;

    if (durationMin > MAX_DURATION) {
      await msg.reply(
        `⚠️ Video is too long (${Math.round(durationMin)} min).\n` +
        `Maximum allowed: ${MAX_DURATION} minutes.\n\n` +
        `Try a shorter video.`
      );
      return;
    }

    const title = videoInfo.title || 'video';
    const safeTitle = title.replace(/[^\w\s-]/g, '').substring(0, 50).trim();
    await msg.reply(`⬇️ Downloading: *${title}*\nPlease wait...`);

    const outputPath = path.join(tmpDir, `${videoId || Date.now()}.mp4`);

    await dlp.execPromise([
      url,
      '-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
      '-o', outputPath,
      '--no-warnings',
      '--no-playlist',
      '--merge-output-format', 'mp4'
    ]);

    if (!fs.existsSync(outputPath)) {
      await msg.reply('❌ Download failed. Please try again.');
      return;
    }

    const stats = fs.statSync(outputPath);
    const fileSizeMB = stats.size / (1024 * 1024);

    // WhatsApp file size limit ~64MB for documents
    if (fileSizeMB > 60) {
      cleanTempFile(outputPath);
      await msg.reply(`❌ File too large (${fileSizeMB.toFixed(1)}MB). WhatsApp limit is ~64MB.\nTry a shorter or lower quality video.`);
      return;
    }

    const media = MessageMedia.fromFilePath(outputPath);
    await client.sendMessage(msg.from, media, {
      sendMediaAsDocument: true,
      filename: `${safeTitle}.mp4`
    });

    cleanTempFile(outputPath);
    logger.info(`Video sent: "${title}" (${fileSizeMB.toFixed(1)}MB) to ${msg.from}`);
  } catch (error) {
    logger.error(`YouTube download error: ${error.message}`);

    if (error.message.includes('not found') || error.message.includes('unavailable')) {
      await msg.reply('❌ Video not found or unavailable.');
    } else if (error.message.includes('private')) {
      await msg.reply('❌ This video is private and cannot be downloaded.');
    } else {
      await msg.reply('❌ Download failed. Please try again or use a different URL.');
    }
  }
}

module.exports = { searchYouTube, downloadVideo };
