import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';

const app = express();
const port = Number(process.env.PORT || 3000);
const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:8081';
app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: '1mb' }));

const client = process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'replace_me'
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

app.get('/health', (_req, res) => res.json({ ok: true, service: 'l2-api' }));
app.post('/api/chat', async (req, res) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message || message.length > 8000) return res.status(400).json({ error: 'Message must be 1–8000 characters.' });
    if (!client) return res.status(503).json({ error: 'Server AI is not configured. Set OPENAI_API_KEY.' });
    const response = await client.responses.create({ model: 'gpt-4.1-mini', input: message });
    res.json({ reply: response.output_text || 'माफ़ कीजिए, जवाब नहीं मिल पाया।' });
  } catch (error) {
    console.error('chat_error', error?.message || error);
    res.status(500).json({ error: 'AI request failed.' });
  }
});

app.listen(port, () => console.log(`L-2 API listening on ${port}`));
