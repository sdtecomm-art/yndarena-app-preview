// Voice to text for the kitchen assistant (v17.1). The person speaks up to 30 seconds; the text comes back into
// the message box so they can check it before sending. Transcription only: the app never speaks back.
// Provider: OpenAI gpt-4o-mini-transcribe (listed at about $0.003 a minute in 2026, to confirm on its pricing page).
const MAX_BYTES = 3_000_000; // 30 s of compressed speech is well under 1 MB
const TYPES = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-m4a': 'm4a' };

async function rawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'binary');
  const chunks = [];
  for await (const c of req) chunks.push(typeof c === 'string' ? Buffer.from(c) : c);
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
  if (!process.env.OPENAI_API_KEY) { res.status(503).json({ error: 'voice_not_configured' }); return; }
  const type = String(req.headers?.['x-audio-type'] || '').split(';')[0];
  const ext = TYPES[type];
  if (!ext) { res.status(415).json({ error: 'format' }); return; }
  const audio = await rawBody(req);
  if (!audio.length) { res.status(400).json({ error: 'empty' }); return; }
  if (audio.length > MAX_BYTES) { res.status(413).json({ error: 'too_long' }); return; }

  const form = new FormData();
  form.append('file', new Blob([audio], { type }), `voice.${ext}`);
  form.append('model', 'gpt-4o-mini-transcribe');
  form.append('language', 'en');
  form.append('prompt', 'Planning dinners for the week: recipes, nights of the week, people, ingredients.');
  try {
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form,
    });
    if (!r.ok) { res.status(r.status === 429 ? 429 : 502).json({ error: r.status === 429 ? 'busy' : 'failed' }); return; }
    const out = await r.json();
    res.status(200).json({ text: String(out.text || '').trim().slice(0, 600) });
  } catch (e) {
    res.status(502).json({ error: 'failed' });
  }
}
