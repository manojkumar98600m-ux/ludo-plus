import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { normalizeEmail, isValidEmail, isValidPassword, normalizeChatMessage, isValidChatMessage } from './validation.js';

const app = express();
// Render terminates TLS at its trusted edge proxy; use the client IP for rate limiting.
app.set('trust proxy', 1);
const port = Number(process.env.PORT || 3000);
const origins = (process.env.CORS_ORIGIN || 'http://localhost:8081')
  .split(',')
  .map(value => value.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => callback(null, !origin || origins.includes(origin))
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false
}));
app.use('/api/chat', rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false
}));

const { Pool } = pg;
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: process.env.DATABASE_SSL === 'true'
        ? { rejectUnauthorized: false }
        : undefined
    })
  : null;
if (pool) {
  pool.on('error', error => {
    console.error('Unexpected PostgreSQL pool error:', error.message);
  });
}
const ai = process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'replace_me'
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 30000, maxRetries: 2 })
  : null;
const secret = process.env.JWT_SECRET;
const configured = () => Boolean(pool && secret && secret.length >= 32);

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function sign(user) {
  return jwt.sign(
    { sub: String(user.id), email: user.email },
    secret,
    { expiresIn: '30d', issuer: 'l2-api', audience: 'l2-app' }
  );
}

function auth(req, res, next) {
  if (!configured()) return res.status(503).json({ error: 'Server auth setup incomplete.' });
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ error: 'Please log in.' });
  try {
    req.user = jwt.verify(header.slice(7), secret, {
      issuer: 'l2-api',
      audience: 'l2-app'
    });
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired.' });
  }
}

app.get('/health', asyncRoute(async (_req, res) => {
  let databaseConnected = false;
  if (pool) {
    try {
      await pool.query('SELECT 1');
      databaseConnected = true;
    } catch {}
  }
  const ready = Boolean(databaseConnected && configured() && ai);
  res.status(ready ? 200 : 503).json({
    ok: ready,
    service: 'l2-api',
    databaseConnected,
    authConfigured: configured(),
    aiConfigured: Boolean(ai)
  });
}));

app.post('/api/auth/signup', asyncRoute(async (req, res) => {
  try {
    if (!configured()) {
      return res.status(503).json({ error: 'Configure DATABASE_URL and JWT_SECRET (32+ chars).' });
    }
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid email required.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ error: 'Password must be 10–128 characters.' });
    }
    const hash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      'INSERT INTO l2_users(email, password_hash) VALUES($1, $2) RETURNING id, email',
      [email, hash]
    );
    const user = result.rows[0];
    return res.status(201).json({
      token: sign(user),
      user: { id: user.id, email: user.email }
    });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'Email already registered.' });
    console.error('Signup failed:', error.message);
    return res.status(500).json({ error: 'Signup failed.' });
  }
}));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  try {
    if (!configured()) return res.status(503).json({ error: 'Server auth setup incomplete.' });
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!isValidEmail(email) || !isValidPassword(password)) {
      return res.status(400).json({ error: 'Valid email and password required.' });
    }
    const result = await pool.query(
      'SELECT id, email, password_hash FROM l2_users WHERE email = $1',
      [email]
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Email or password incorrect.' });
    }
    return res.json({
      token: sign(user),
      user: { id: user.id, email: user.email }
    });
  } catch (error) {
    console.error('Login failed:', error.message);
    return res.status(500).json({ error: 'Login failed.' });
  }
}));

app.get('/api/auth/me', auth, asyncRoute(async (req, res) => {
  const result = await pool.query(
    'SELECT id, email FROM l2_users WHERE id = $1',
    [req.user.sub]
  );
  if (!result.rows[0]) return res.status(401).json({ error: 'Account not found.' });
  return res.json({ user: result.rows[0] });
}));

app.get('/api/history', auth, asyncRoute(async (req, res) => {
  const result = await pool.query(
    'SELECT id, role, content, created_at FROM l2_messages WHERE user_id = $1 ORDER BY id DESC LIMIT 50',
    [req.user.sub]
  );
  return res.json({ messages: result.rows.reverse() });
}));

app.post('/api/chat', auth, asyncRoute(async (req, res) => {
  const message = normalizeChatMessage(req.body?.message);
  if (!isValidChatMessage(message)) {
    return res.status(400).json({ error: 'Message must be 1–8000 characters.' });
  }
  if (!ai) return res.status(503).json({ error: 'Set OPENAI_API_KEY on server.' });

  const client = await pool.connect();
  try {
    const history = await client.query(
      'SELECT role, content FROM l2_messages WHERE user_id = $1 ORDER BY id DESC LIMIT 20',
      [req.user.sub]
    );
    const conversation = history.rows.reverse().map(item => ({
      role: item.role,
      content: item.content
    }));
    conversation.push({ role: 'user', content: message });

    const response = await ai.responses.create({
      model: 'gpt-4.1-mini',
      instructions: 'You are L-2, a helpful personal AI assistant. Reply naturally and clearly. Prefer Hindi when the user writes in Hindi. Use the conversation history when relevant. Never claim to have performed actions you did not perform.',
      input: conversation,
      max_output_tokens: 900
    });
    const reply = response.output_text || 'माफ़ कीजिए, जवाब नहीं मिल पाया।';

    await client.query('BEGIN');
    await client.query(
      'INSERT INTO l2_messages(user_id, role, content) VALUES($1, $2, $3), ($1, $4, $5)',
      [req.user.sub, 'user', message, 'assistant', reply]
    );
    await client.query('COMMIT');
    return res.json({ reply });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('Chat failed:', error.message);
    return res.status(500).json({ error: 'AI request failed. Please try again.' });
  } finally {
    client.release();
  }
}));

app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));

app.use((error, _req, res, _next) => {
  if (res.headersSent) return;
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ error: 'Invalid JSON body.' });
  }
  console.error('Unhandled API error:', error?.message || 'Unknown error');
  return res.status(500).json({ error: 'Internal server error.' });
});

let server;

async function start() {
  if (pool) {
    await pool.query(`CREATE TABLE IF NOT EXISTS l2_users (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await pool.query(`CREATE TABLE IF NOT EXISTS l2_messages (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES l2_users(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
      content TEXT NOT NULL CHECK (length(content) <= 8000),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await pool.query(
      'CREATE INDEX IF NOT EXISTS l2_messages_user_created_idx ON l2_messages(user_id, created_at DESC)'
    );
    console.log('L-2 database schema ready');
  }
  server = app.listen(port, () => console.log('L-2 API listening on ' + port));
}

async function shutdown(signal) {
  console.log('L-2 received ' + signal + ', shutting down');
  if (server) {
    await new Promise(resolve => server.close(resolve));
  }
  if (pool) await pool.end();
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start().catch(async error => {
  console.error('L-2 startup failed:', error.message);
  if (pool) await pool.end().catch(() => {});
  process.exit(1);
});
