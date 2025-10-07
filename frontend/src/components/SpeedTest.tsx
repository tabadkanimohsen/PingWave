import React, { useEffect, useState } from 'react';
import axios from 'axios';

type Result = {
  ping: number;
  download: string;
  upload: string;
  at: string; // timestamp readable
};

const STORAGE_KEY = 'pingwave_history_v1';

const SpeedTest: React.FC = () => {
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<Result[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // load history from localStorage on mount
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setHistory(JSON.parse(raw));
      }
    } catch (e) {
      console.warn('failed to read history', e);
    }
  }, []);

  useEffect(() => {
    // persist history whenever it changes
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch (e) {
      console.warn('failed to save history', e);
    }
  }, [history]);

  const nowString = () => {
    const d = new Date();
    const YYYY = d.getFullYear();
    const MM = String(d.getMonth() + 1).padStart(2, '0');
    const DD = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${YYYY}-${MM}-${DD} ${hh}:${mm}`;
  };

  const startTest = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await axios.get('/api/test');
      const data = {
        ping: Number(res.data.ping),
        download: String(res.data.download),
        upload: String(res.data.upload),
        at: nowString(),
      } as Result;
      setResult(data);
      setHistory(prev => [data, ...prev].slice(0, 50)); // حد تاریخچه: 50 آیتم
    } catch (err: any) {
      console.error(err);
      setError('خطا در اتصال به سرور. لطفا مطمئن شوید backend روشن است.');
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn(e);
    }
  };

  return (
    <div className="max-w-xl mx-auto mt-12 p-6 bg-white shadow rounded">
      <h1 className="text-2xl font-bold mb-4">PingWave</h1>

      <div className="flex items-center gap-4 mb-4">
        <button
          onClick={startTest}
          disabled={loading}
          className={`px-4 py-2 rounded text-white ${loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
        >
          {loading ? 'Testing...' : 'Start Test'}
        </button>
        <button
          onClick={clearHistory}
          className="px-3 py-2 rounded border text-sm text-gray-700 hover:bg-gray-50"
        >
          پاک کردن تاریخچه
        </button>
      </div>

      {error && <div className="mb-4 text-red-600">{error}</div>}

      {result && (
        <div className="mb-4 p-4 bg-gray-50 rounded">
          <div className="text-sm text-gray-500">نتیجه آخر — {result.at}</div>
          <div className="mt-2 grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-sm text-gray-500">Ping</div>
              <div className="text-xl font-semibold">{result.ping} ms</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-gray-500">Download</div>
              <div className="text-xl font-semibold">{result.download} Mbps</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-gray-500">Upload</div>
              <div className="text-xl font-semibold">{result.upload} Mbps</div>
            </div>
          </div>
        </div>
      )}

      <h2 className="text-lg font-medium mb-2">تاریخچهٔ تست‌ها</h2>
      {history.length === 0 ? (
        <div className="text-sm text-gray-500">تاریخی موجود نیست — یک تست اجرا کن.</div>
      ) : (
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
