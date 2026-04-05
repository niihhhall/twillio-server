/**
 * server.js — Entry point for the Twilio SMS Webhook Server
 *
 * Responsibilities:
 *  - Boot Express
 *  - Register middleware (body parsing, Twilio signature validation)
 *  - Mount the /sms route
 *  - Start listening
 *  - Write logs to both console AND logs/sms.log
 */

'use strict';

// ── 1. Load environment variables from .env file ──────────────────────────────
require('dotenv').config();
process.on('uncaughtException', (err) => console.error('[FATAL-EXCEPTION]', err));
process.on('unhandledRejection', (reason, promise) => console.error('[FATAL-REJECTION]', reason));

const express = require('express');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { smsRouter } = require('./routes/sms');
const { voiceRouter } = require('./routes/voice');
const { twilioSignatureMiddleware } = require('./middleware/twilioSignature');

const app = express();
const PORT = 4000;
// const PORT = process.env.PORT || 4000;

// ── 2. File-based logging setup ───────────────────────────────────────────────
//       All console output is also written to logs/sms.log
const logsDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const logStream = fs.createWriteStream(path.join(logsDir, 'sms.log'), { flags: 'a' });

// Patch console.log so it also writes to the log file with a timestamp
const _origLog = console.log.bind(console);
console.log = (...args) => {
    const line = `[${new Date().toISOString()}] ` + args.join(' ');
    _origLog(line);
    logStream.write(line + '\n');
};
const _origErr = console.error.bind(console);
console.error = (...args) => {
    const line = `[${new Date().toISOString()}] [ERROR] ` + args.join(' ');
    _origErr(line);
    logStream.write(line + '\n');
};

// ── 2.5. Request Logger (Moved to top of middleware)
app.use((req, res, next) => {
    console.log(`[INCOMING] ${req.method} ${req.url} (Remote: ${req.ip})`);
    next();
});

// ── 3. Parse URL-encoded bodies that Twilio sends (application/x-www-form-urlencoded)
app.use(express.urlencoded({ extended: false }));

// ── 4. Parse JSON bodies (for any future REST endpoints you might add)
app.use(express.json());

// ── 5. Twilio Signature Validation Middleware
//       Validates the X-Twilio-Signature header to confirm requests are from Twilio.
//       Enable this in production by setting VALIDATE_TWILIO_SIGNATURE=true in .env
console.log('[DEBUG] Registering middleware stack');
app.use(['/sms', '/voice'], twilioSignatureMiddleware);

// ── 6. Mount the SMS and Voice webhook routes
app.use('/sms', smsRouter);
app.use('/voice', voiceRouter);

// ── 7. Basic health-check endpoint
app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'twilio-sms-webhook' });
});

// ── 8. Endpoint to view recent logs in browser (last 50 lines)
app.get('/logs', (_req, res) => {
    const logFile = path.join(logsDir, 'sms.log');
    if (!fs.existsSync(logFile)) return res.send('No logs yet.');
    const lines = fs.readFileSync(logFile, 'utf-8').split('\n').filter(Boolean).slice(-50);
    res.type('text/plain').send(lines.join('\n'));
});

// ── 9. Catch-all 404 for unknown routes
app.use((_req, res) => {
    res.status(404).json({ error: 'Not Found' });
});

// ── 10. Global error handler
app.use((err, _req, res, _next) => {
    console.error('[ERROR]', err);
    res.status(500).json({ error: 'Internal Server Error' });
});

// ── 11. Start the server
const server = http.createServer(app);

server.on('request', (req, res) => {
    // This is raw HTTP logging, even hits that don't reach Express
    console.log(`[HTTP-RAW] ${req.method} ${req.url} (Remote: ${req.socket.remoteAddress})`);
});

server.on('connection', (socket) => {
    console.log(`[TCP-CONN] New connection from ${socket.remoteAddress}:${socket.remotePort}`);
});

server.listen(PORT, '127.0.0.1', async () => {
    console.log(`✅  Twilio SMS webhook server running on http://127.0.0.1:${PORT}`);
    console.log(`   GET  http://127.0.0.1:${PORT}/health ← Health check`);
    console.log(`   GET  http://127.0.0.1:${PORT}/logs   ← View recent log entries`);

    // ── 12. Keep-Alive: Ping itself every 2 minutes to keep tunnel 'hot' ────────
    //        This prevents the "Cold Start" 15s timeout that causes 502s.
    setInterval(() => {
        http.get(`http://127.0.0.1:${PORT}/health`, (res) => {
            // Quietly ping to keep socket warm
        }).on('error', (err) => {
            console.error('[KEEP-ALIVE-ERR]', err.message);
        });
    }, 120000); // 2 minutes

    // ── 13. Ngrok initialization (commented out to use CLI)
    /*
        if (process.env.NGROK_AUTHTOKEN) {
            ...
        }
    */
});

module.exports = app;
