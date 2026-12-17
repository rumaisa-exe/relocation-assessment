const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');

function createApp({ jwtSecret, uploadDir, clientOrigin }) {
  if (!jwtSecret) throw new Error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
  fs.mkdirSync(uploadDir, { recursive: true });
  const app = express();
  app.locals.jwtSecret = jwtSecret;
  app.locals.uploadDir = uploadDir;

  app.use(cors({ origin: clientOrigin || 'http://localhost:5173' }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/applications', require('./routes/customer'));
  app.use('/api/reviewer', require('./routes/reviewer'));
  app.use('/api/owner', require('./routes/owner'));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // Errors: short message to the client, no personal data in logs (NFR-06).
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File is larger than 5 MB' : 'Upload failed';
      return res.status(400).json({ error: msg, field: 'file' });
    }
    if (err.status) return res.status(err.status).json({ error: err.message, field: err.field });
    console.error(`[error] ${req.method} ${req.path}: ${err.name}`);
    return res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}

module.exports = { createApp };
