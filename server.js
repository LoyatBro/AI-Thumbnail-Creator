require('dotenv').config();

const express = require('express');
const path = require('path');
const generateRoute = require('./routes/generate');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'YouTube Thumbnail Remix' });
});

app.use('/api', generateRoute);

app.use((err, _req, res, _next) => {
  console.error('[server] Unhandled error:', err.message);
  res.status(500).json({ error: 'Unexpected server error. Please try again.' });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`YouTube Thumbnail Remix running at http://localhost:${PORT}`);
});
