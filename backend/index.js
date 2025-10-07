require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// helper: get client IP from request (trust x-forwarded-for if present)
function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    // x-forwarded-for may be "client, proxy1, proxy2"
    return forwarded.split(',')[0].trim();
  }
  // req.ip may be ::1, ::ffff:127.0.0.1 etc.
  return req.ip || req.connection.remoteAddress || null;
}

// helper: call geoip service (ipapi.co)
async function fetchGeo(ip) {
  try {
    const url = ip ? `https://ipapi.co/${ip}/json/` : `https://ipapi.co/json/`;
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) return null;
    const data = await res.json();
    // ipapi returns fields like ip, city, region, country_name, country_code, latitude, longitude, languages
    return {
      ip: data.ip || ip || null,
      city: data.city || null,
      region: data.region || null,
      country: data.country_name || data.country || null,
      country_code: data.country_code || null,
      latitude: data.latitude || data.lat || null,
      longitude: data.longitude || data.lon || null,
      // ipapi returns languages as a comma separated list (e.g. "en-US,fr")
      languages: data.languages || null,
    };
  } catch (e) {
    console.warn('GeoIP error', e);
    return null;
  }
}

// generate a suggested i18n language code from geo info
function suggestLangFromGeo(geo) {
  if (!geo) return 'en';
  // prefer first language from geo.languages (if ipapi gives "fa,ru")
  const langsStr = geo.languages || '';
  const list = langsStr.split(',').map(s => s.split('-')[0].toLowerCase()).filter(Boolean);
  // prioritize fa,en,de,ru if present
  const preferred = ['fa', 'en', 'de', 'ru'];
  for (const p of preferred) if (list.includes(p)) return p;
  // fallback to first detected or english
  return list[0] || 'en';
}

app.get('/api/test', async (req, res) => {
  // allow ?ip=... for local testing
  const testIp = req.query.ip || null;
  const clientIp = testIp || getClientIp(req);

  const ping = Math.floor(Math.random() * 50) + 5;
  const download = (Math.random() * 200).toFixed(2);
  const upload = (Math.random() * 50).toFixed(2);

  // fetch geo (non-blocking but we await it here to include in response)
  const geo = await fetchGeo(clientIp);
  const suggestedLang = suggestLangFromGeo(geo);

  res.json({
    ping,
    download,
    upload,
    geo: geo, // may be null
    suggestedLang, // e.g. 'en' or 'fa'
  });
});

app.get('/', (req, res) => res.send('PingWave API is running'));

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
