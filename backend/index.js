require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// یک endpoint ساده که شبیه‌سازی سرعت برمی‌گرداند
app.get('/api/test', (req, res) => {
  const ping = Math.floor(Math.random() * 50) + 5;      // ms
  const download = (Math.random() * 200).toFixed(2);    // Mbps
  const upload = (Math.random() * 50).toFixed(2);       // Mbps
  res.json({ ping, download, upload });
});

app.get('/', (req, res) => res.send('PingWave API is running'));

// این خط اصلاح شده — از template literal استفاده شده
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
