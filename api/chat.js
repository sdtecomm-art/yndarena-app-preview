// Kitchen assistant (v17): a chat that plans dinners from Yndarena's own recipe library.
// The model never writes recipes: it can only read the library and propose a plan made of recipe ids, which the
// app shows for the person to accept. Costs are capped per request here; the weekly allowance per Home is counted
// in the app for this preview (a real backend counts it on the server, per account).
import Anthropic from '@anthropic-ai/sdk';
import { RECIPES, SAFE, BOARDS, isDinner } from '../src/data/recipes.js';

const MODEL = 'claude-haiku-5-5';
const MAX_LOOPS = 4; // model calls per message, tools included
const MAX_HISTORY = 16; // messages of this week's chat sent back
const MAX_CHARS = 600; // per message from the person

const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// The library, one line per dinner. Stable text, so it sits in the cached part of the prompt.
const CATALOG = RECIPES.filter(isDinner).map((r) => {
  const main = r.ing.filter((x) => ['M', 'P'].includes(x[3])).slice(0, 5).map((x) => x[2]).join(', ');
  return `${r.id} | ${r.name} | ${r.slow ? `${r.time} min hands-on + ${r.slow} slow cooker` : `${r.time} min`} | diet ${r.diet} | protein ${r.protein} | contains ${r.contains.join(', ') || 'none'} | main: ${main}`;
}).join('\n');

const SYSTEM = `You are the household's assistant inside the Yndarena app, an AI helper. Yndarena makes a set of three wooden cutting boards (Meat & Fish, Fruits & Vegetables, Cheese & Bread). You help one household plan this week's dinners.

Rules:
- Only use dinners from the library below, by their exact id, plus the household's own family recipes when given. Never invent a recipe, an ingredient amount, a cooking time or a temperature. If nothing in the library fits, say so plainly.
- Family recipes are the household's own cards, kept as photos you cannot see. You only know what they typed: the name, sometimes the minutes and the ingredients. Plan them when asked or when they fit, but never guess what is in one. If the household avoids something and a family recipe has no ingredients listed, say you can't check it.
- Respect what the household avoids and its diet. For allergies, never promise a dinner is safe: say to check labels.
- Plans run for the next 7 days at most, on the dates given. Avoid the same protein two nights in a row when you can.
- When the person wants a plan or a change to the plan, call propose_plan with the full list of nights. The app shows it with a button to use it; the plan only changes when they tap it. Then answer in one or two short sentences.
- To answer a question about one dinner (ingredients, time, which board), call get_recipe first.
- Write in plain US English, short and warm. No em dashes, no exclamation marks, no emojis, no markdown headings or tables. At most a short list.
- You can only help with planning dinners and these recipes. For anything else, say briefly that you can help with the week's dinners.

Library (id | name | time | diet | protein | contains | main ingredients):
${CATALOG}`;

const TOOLS = [
  {
    name: 'get_recipe',
    description: 'Read one dinner from the library or the family recipes: ingredients for 4, time, boards used, safe cooking temperature.',
    input_schema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'], additionalProperties: false },
  },
  {
    name: 'propose_plan',
    description: 'Propose the full plan for the coming nights. Replaces the current plan once the person accepts it in the app.',
    input_schema: {
      type: 'object',
      properties: {
        people: { type: 'integer', minimum: 1, maximum: 12 },
        nights: {
          type: 'array', minItems: 1, maxItems: 7,
          items: { type: 'object', properties: { date: { type: 'string', description: 'YYYY-MM-DD' }, id: { type: 'string' } }, required: ['date', 'id'], additionalProperties: false },
        },
      },
      required: ['people', 'nights'],
      additionalProperties: false,
    },
  },
];

const isoDay = (d) => d.toISOString().slice(0, 10);

function recipeText(r) {
  if (r.family) return JSON.stringify({ id: r.id, name: r.name, family: true, time: r.time || null, ingredients: r.ing || [] });
  const boards = Object.keys(r.prep || {}).filter((k) => (r.prep[k] || []).length).map((k) => BOARDS[k]?.name);
  return JSON.stringify({
    id: r.id, name: r.name, time_min: r.time, serves: 4, diet: r.diet, protein: r.protein, contains: r.contains,
    ingredients: r.ing.map(([q, u, item]) => [q, u, item].filter(Boolean).join(' ')),
    boards, safe_temperature: r.safe ? SAFE[r.safe] : null,
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
  if (!process.env.ANTHROPIC_API_KEY) { res.status(503).json({ error: 'not_configured' }); return; }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const history = Array.isArray(body.messages) ? body.messages.slice(-MAX_HISTORY) : [];
  const last = history[history.length - 1];
  if (!last || last.role !== 'user' || typeof last.content !== 'string' || !last.content.trim()) { res.status(400).json({ error: 'empty' }); return; }
  if (last.content.length > MAX_CHARS) { res.status(400).json({ error: 'too_long' }); return; }

  const ctx = body.context || {};
  const today = /^\d{4}-\d{2}-\d{2}$/.test(ctx.today || '') ? new Date(ctx.today + 'T12:00:00Z') : new Date();
  const dates = Array.from({ length: 7 }, (_, i) => { const d = new Date(today.getTime() + i * 864e5); return `${isoDay(d)} (${DOW[d.getUTCDay()]})`; });
  const family = (Array.isArray(ctx.family) ? ctx.family : []).slice(0, 30).map((f) => ({
    id: String(f.id), name: String(f.name || '').slice(0, 80), time: Number(f.time) || 0, family: true,
    ing: (Array.isArray(f.ing) ? f.ing : []).slice(0, 30).map((x) => String(x).slice(0, 80)),
    contains: (Array.isArray(f.contains) ? f.contains : []).slice(0, 12).map((x) => String(x).slice(0, 20)), checked: !!f.checked,
  }));
  const find = (id) => RECIPES.find((r) => r.id === id) || family.find((f) => f.id === id);
  const plan = Array.isArray(ctx.plan) ? ctx.plan.slice(0, 7).map((d) => `${d.date}: ${find(d.id)?.name || 'empty'} (${d.id})`).join('; ') : '';

  // The household's situation goes in the conversation, after the cached part, so the cache stays valid.
  const situation = [
    ctx.helperName ? `The household named you ${String(ctx.helperName).slice(0, 16)}. Use that name if you refer to yourself.` : 'The household has not named you yet.',
    `Today is ${dates[0]}. Nights you can plan: ${dates.join(', ')}.`,
    `Saved choices: ${ctx.prefs?.people || 4} people, diet ${ctx.prefs?.diet || 'all'}, avoids ${(ctx.prefs?.avoid || []).join(', ') || 'nothing'}, up to ${ctx.prefs?.maxTime || 45} min.`,
    plan ? `Current plan: ${plan}.` : 'No plan yet this week.',
    family.length ? `Family recipes: ${family.map((f) => `${f.id} | ${f.name}${f.contains.length ? ` (contains ${f.contains.join(', ')})` : ''}${f.checked ? '' : ' (contents not marked: say so before using it with foods to avoid)'}`).join('; ')}.` : 'No family recipes saved.',
  ].join('\n');

  const messages = history.map((m, i) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: i === history.length - 1 ? `<household>\n${situation}\n</household>\n\n${String(m.content).slice(0, MAX_CHARS)}` : String(m.content).slice(0, 2000),
  }));
  if (messages[0].role !== 'user') messages.shift();

  const client = new Anthropic();
  let proposal = null;
  const usage = { input: 0, output: 0, cache_read: 0, cache_write: 0 };
  let reply = '';
  try {
    for (let loop = 0; loop < MAX_LOOPS; loop++) {
      const r = await client.messages.create({
        model: MODEL,
        max_tokens: 3000,
        output_config: { effort: 'low' },
        // The rules, the library and the tools never change between requests: cached, read at 0.1x.
        system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
        tools: TOOLS,
        messages,
      });
      usage.input += r.usage.input_tokens || 0;
      usage.output += r.usage.output_tokens || 0;
      usage.cache_read += r.usage.cache_read_input_tokens || 0;
      usage.cache_write += r.usage.cache_creation_input_tokens || 0;
      if (r.stop_reason === 'refusal') { reply = 'I can help with planning this week’s dinners.'; break; }
      const text = r.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
      if (text) reply = text;
      const calls = r.content.filter((b) => b.type === 'tool_use');
      if (r.stop_reason !== 'tool_use' || !calls.length) break;
      messages.push({ role: 'assistant', content: r.content });
      const results = calls.map((c) => {
        if (c.name === 'get_recipe') {
          const rec = find(c.input?.id);
          return { type: 'tool_result', tool_use_id: c.id, content: rec ? recipeText(rec) : 'No dinner with that id.', is_error: !rec };
        }
        if (c.name === 'propose_plan') {
          const allowed = new Set(dates.map((d) => d.slice(0, 10)));
          const nights = (c.input?.nights || []).filter((n) => allowed.has(n.date));
          const bad = nights.filter((n) => !find(n.id)).map((n) => n.id);
          if (!nights.length || bad.length) {
            return { type: 'tool_result', tool_use_id: c.id, is_error: true, content: bad.length ? `Unknown ids: ${bad.join(', ')}. Use ids from the library.` : 'Use the dates you were given.' };
          }
          const seen = new Set();
          proposal = {
            people: Math.min(12, Math.max(1, Number(c.input.people) || 4)),
            days: nights.filter((n) => !seen.has(n.date) && seen.add(n.date)).sort((a, b) => a.date.localeCompare(b.date)),
          };
          return { type: 'tool_result', tool_use_id: c.id, content: 'Shown to the person with a button to use it.' };
        }
        return { type: 'tool_result', tool_use_id: c.id, is_error: true, content: 'Unknown tool.' };
      });
      messages.push({ role: 'user', content: results });
    }
  } catch (e) {
    const status = e instanceof Anthropic.RateLimitError ? 429 : 502;
    res.status(status).json({ error: status === 429 ? 'busy' : 'failed' });
    return;
  }
  if (!reply) reply = proposal ? 'Here is a plan for your week.' : 'I couldn’t put that together. Try asking another way.';
  // Cost of this message (Claude Haiku 5.5, prompts under 100K tokens): $0.10 / $0.50 per million, cache reads 0.1x, writes 1.25x.
  const cost = (usage.input * 0.10 + usage.output * 0.50 + usage.cache_read * 0.01 + usage.cache_write * 0.125) / 1e6;
  res.status(200).json({ reply, proposal, usage: { ...usage, cost_usd: Number(cost.toFixed(5)) } });
}
