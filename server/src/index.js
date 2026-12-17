require('dotenv').config();
const path = require('path');
const { openDb } = require('./db');
const { createApp } = require('./app');

openDb(process.env.DB_FILE || path.join(__dirname, '..', 'data', 'app.db'));
const app = createApp({
  jwtSecret: process.env.JWT_SECRET,
  uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'),
  clientOrigin: process.env.CLIENT_ORIGIN,
});
const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
