// ================================================
//  X FITNESS GYM MANAGEMENT SYSTEM — server.js
//  Node.js + Express + MongoDB Backend
// ================================================

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// ── Middleware ──────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Serve Frontend Static Files ─────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ──────────────────────────────────
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/members',    require('./routes/members'));
app.use('/api/trainers',   require('./routes/trainers'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/payments',   require('./routes/payments'));
app.use('/api/health',     require('./routes/health'));
app.use('/api/dashboard',  require('./routes/dashboard'));

// ── Serve Frontend ──────────────────────────────
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')));

// ── MongoDB Connection ──────────────────────────
mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('✅ MongoDB Connected!');
    await require('./seedData')();
  })
  .catch(err => {
    console.error('❌ MongoDB Error:', err.message);
    console.log('⚠️  Server running without DB (API calls will fail)');
  });

// ── Start Server ────────────────────────────────
const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n💪 X FITNESS Server running at: http://localhost:${PORT}`);
    console.log(`\n🔑 Login Credentials:`);
    console.log(`   Admin → admin / admin123\n`);
  });
}

module.exports = app;
