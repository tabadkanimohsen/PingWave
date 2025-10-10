// src/components/SpeedTest.tsx
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import '../i18n';

type Result = {
  ping: number;
  download: string;
  upload: string;
  at: string;
};

const STORAGE_KEY = 'pingwave_history_v1';

const countryToLang = (countryCode: string | null) => {
  if (!countryCode) return 'en';
  const c = countryCode.toUpperCase();
  if (['IR', 'AF', 'TJ'].includes(c)) return 'fa';
  if (['DE', 'AT', 'CH', 'LI'].includes(c)) return 'de';
  if (['RU', 'BY', 'KZ', 'UA'].includes(c)) return 'ru';
  return 'en';
};

const sanitizeHistoryItem = (h: any): Result => {
  // normalize older/invalid entries
  const ping = Number(h?.ping) || 0;
  const download = (h?.download !== undefined && h?.download !== null) ? String(h.download) : 'N/A';
  const upload = (h?.upload !== undefined && h?.upload !== null) ? String(h.upload) : 'N/A';
  const at = h?.at || (new Date()).toLocaleString();
  return { ping, download, upload, at };
};

const SpeedTest: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ ip?: string; city?: string; region?: string; country?: string } | null>(null);
  const [showLocation, setShowLocation] = useState(false);

  useEffect(() => {
    // load and sanitize history
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const clean = parsed.map(sanitizeHistoryItem);
          setHistory(clean);
          // overwrite stored history with sanitized version (optional)
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch(e){/*ignore*/ }
        } else {
          // not an array -> clear it
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch (e) {
      console.warn('history load failed', e);
      try { localStorage.removeItem(STORAGE_KEY); } catch(e){/*ignore*/}
    }

    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(() => setShowLocation(true));
    } else {
      setShowLocation(true);
    }

    // deferred geoip
    const fetchGeo = async () => {
      try {
        const resp = await axios.get('/api/geoip', { timeout: 5000 });
        const data = resp.data || {};
        // set partial location even if some fields missing
        setLocation({
          ip: data.ip || data.query || '',
          city: data.city || data.city_name || '',
          region: data.region || data.region_name || '',
          country: data.country_code || data.country || ''
        });
        const lang = countryToLang(data.country_code || data.country || null);
        try { i18n.changeLanguage(lang); } catch(e){ console.warn('i18n change failed', e); }
      } catch (err: any) {
        console.warn('geoip fetch error', err?.message || err);
        // try a fallback public service if desired (still via backend ideally)
        // keep location as null — UI will show '...'
      }
    };

    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(fetchGeo, { timeout: 2000 });
    } else {
      const t = setTimeout(fetchGeo, 700);
      return () => clearTimeout(t);
    }
  }, [i18n]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(history)); } catch (e) { console.warn(e); }
  }, [history]);

  const nowString = () => (new Date()).toLocaleString();

  const startTest = async () => {
    setLoading(true); setError(null); setResult(null);
    try {
      const res = await axios.get('/api/test');
      const raw = res.data || {};
      // sanitize result fields defensively
      const data: Result = {
        ping: Number(raw.ping) || 0,
        download: raw.download !== undefined && raw.download !== null ? String(raw.download) : 'N/A',
        upload: raw.upload !== undefined && raw.upload !== null ? String(raw.upload) : 'N/A',
        at: nowString(),
      };
      setResult(data);
      setHistory(prev => [data, ...prev].slice(0, 50));
    } catch (err: any) {
      console.error('startTest error', err);
      setError(t('errorConnect') || 'Connection error');
    } finally { setLoading(false); }
  };

  const clearHistory = () => {
    setHistory([]);
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { console.warn(e); }
  };

  const renderLocationText = () => {
    if (!location) return '...';
    const parts: string[] = [];
    if (location.city) parts.push(location.city);
    if (location.region) parts.push(location.region);
    const country = location.country || '';
    const prefix = parts.join(', ');
    const comma = prefix && country ? ', ' : '';
    return `${prefix}${comma}${country}${location.ip ? ` — ${location.ip}` : ''}` || '...';
  };

  return (
    <div className="max-w-xl mx-auto mt-12 p-6 bg-white shadow rounded">
      <h1 className="text-2xl font-bold mb-2">{t('title')}</h1>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <label htmlFor="langSelect" className="text-sm text-gray-600">{t('location')}:</label>
          <div
            className="text-sm text-gray-700 truncate"
            aria-live="polite"
            style={{ minHeight: '1rem', maxWidth: '260px' }}
          >
            {showLocation ? renderLocationText() : ' '}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="langSelect" className="sr-only">Language</label>
          <select
            id="langSelect"
            name="lang"
            value={i18n.language}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
            className="border rounded px-2 py-1 text-sm"
          >
            <option value="en">English</option>
            <option value="fa">فارسی</option>
            <option value="de">Deutsch</option>
            <option value="ru">Русский</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-4">
        <button
          onClick={startTest}
          disabled={loading}
          className={`px-4 py-2 rounded text-white ${loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
        >
          {loading ? t('testing') : t('start')}
        </button>

        <button onClick={clearHistory} className="px-3 py-2 rounded border text-sm text-gray-700 hover:bg-gray-50">
          {t('clearHistory')}
        </button>
      </div>

      {error && <div className="mb-4 text-red-600" role="alert">{error}</div>}

      {result && (
        <div className="mb-4 p-4 bg-gray-50 rounded">
          <div className="text-sm text-gray-500">— {result.at}</div>
          <div className="mt-2 grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-sm text-gray-500">{t('ping')}</div>
              <div className="text-xl font-semibold">{result.ping} ms</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-gray-500">{t('download')}</div>
              <div className="text-xl font-semibold">{result.download} Mbps</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-gray-500">{t('upload')}</div>
              <div className="text-xl font-semibold">{result.upload} Mbps</div>
            </div>
          </div>
        </div>
      )}

      <h2 className="text-lg font-medium mb-2">{t('history')}</h2>

      {history.length === 0 ? <div className="text-sm text-gray-500">{t('noHistory')}</div> : (
        <div className="space-y-2 max-h-64 overflow-auto">
          {history.map((h, idx) => (
            <div key={idx} className="flex justify-between items-center p-2 border rounded">
              <div>
                <div className="text-sm text-gray-600">{h.at}</div>
                <div className="text-sm">
                  <span className="font-semibold">{h.download}</span> Mbps ↓ —
                  <span className="font-semibold ml-2">{h.upload}</span> Mbps ↑
                </div>
              </div>
              <div className="text-sm text-gray-700">{h.ping} ms</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SpeedTest;
