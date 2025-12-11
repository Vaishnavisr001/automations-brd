// server/index.js
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const fetch = require('node-fetch'); // or use openai sdk
const cors = require('cors');

const app = express();
app.use(cors()); // Allow Angular dev server to call this
app.use(bodyParser.json());

const OPENAI_KEY = process.env.OPENAI_KEY; // set in env
if (!OPENAI_KEY) {
  console.warn('OPENAI_KEY not set — AI generation will fail until you set it.');
}

app.post('/api/generate', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: 'prompt required' });

  try {
    // Example using OpenAI chat completions (replace with official SDK if you prefer)
    const body = {
      model: 'gpt-4o-mini', // pick the model available to you
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 800
    };

    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_KEY}`
      },
      body: JSON.stringify(body)
    });

    const jr = await r.json();
    const text = jr?.choices?.[0]?.message?.content ?? '';

    return res.json({ text });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'generation failed' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', openai_configured: !!OPENAI_KEY });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`AI proxy listening on ${port}`));