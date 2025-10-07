import React, { useState } from 'react';
import axios from 'axios';

const SpeedTest: React.FC = () => {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const startTest = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/test'); // proxy => http://localhost:5000
      setResult(res.data);
    } catch (err) {
      alert('خطا در اتصال به سرور.');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 bg-white shadow rounded">
      <h1 className="text-2xl font-bold mb-4">PingWave</h1>
      <button onClick={startTest} className="bg-blue-500 text-white px-4 py-2 rounded mb-4">
        {loading ? 'Testing...' : 'Start Test'}
      </button>
      {result && (
        <div>
          <p>Ping: {result.ping} ms</p>
          <p>Download: {result.download} Mbps</p>
          <p>Upload: {result.upload} Mbps</p>
        </div>
      )}
    </div>
  );
};

export default SpeedTest;
