/**
 * backend/index.js
 * Express server: serves frontend build + provides /api/geoip proxy with cache and security headers
 */
const express = require('express');
const axios = require('axios');
const NodeCache = require('node-cache');
const helmet = require('helmet');
const compression = require('compression');
const path = require('path');
const cors = require('cors');

const PORT = process.env.PORT || 5000;
const app = express();

// small in-memory cache for geoip responses
const geoCache = new NodeCache({ stdTTL: 60 * 60 }); // cache 1 hour

// security + compression middlewares
app.use(helmet());
app.use(compression());
app.use(cors());
app.use(express.json());

// simple healthcheck
app.get('/api/health', (req, res) => res.json({ ok: true, time: Date.now() }));

// Proxy + cache GeoIP endpoint
app.get('/api/geoip', async (req, res) => {
  try {
    const cached = geoCache.get('geo_default');
    if (cached) {
      return res
        .set({
          'Cache-Control': 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        })
        .json(cached);
    }

    const forwarded = (req.headers['x-forwarded-for'] || '').toString().split(',').map(s => s.trim()).filter(Boolean);
    const ipFromHeader = forwarded.length ? forwarded[0] : null;
    const remoteIp = req.socket && req.socket.remoteAddress ? req.socket.remoteAddress : null;
    const ipToQuery = (ipFromHeader && !ipFromHeader.startsWith('::1') && ipFromHeader !== '127.0.0.1') ? ipFromHeader
                     : (remoteIp && !remoteIp.includes('::1') && !remoteIp.includes('127.0.0.1') ? remoteIp : null);

    const url = ipToQuery ? `https://ipwhois.app/json/${ipToQuery}` : 'https://ipwhois.app/json/';
    const r = await axios.get(url, { timeout: 5000 });
    const data = r.data || {};

    geoCache.set('geo_default', data);
    res.set({
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    }).json(data);
  } catch (err) {
    console.error('geoip proxy failed:', err?.message || err);
    res.set({
      'Cache-Control': 'public, max-age=60',
      'X-Content-Type-Options': 'nosniff',
    }).status(500).json({ error: 'geoip failed' });
  }
});

// Example test endpoint
app.get('/api/test', (req, res) => {
  const ping = Math.floor(Math.random() * 50) + 5;
  const download = (Math.random() * 200).toFixed(2);
  const upload = (Math.random() * 50).toFixed(2);
  res.json({ ping, download, upload });
});

// Serve frontend build if present
const buildPath = path.join(__dirname, '..', 'frontend', 'build');
app.use(express.static(buildPath, {
  maxAge: '1d',
  setHeaders: (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
  }
}));

// ---- FIX: use app.use() to serve index.html for SPA (compatible with Express v5) ----
app.use((req, res) => {
  res.sendFile(path.join(buildPath, 'index.html'));
});

// start server
app.listen(PORT, () => {
  console.log(`PingWave server running on port ${PORT}`);
});
