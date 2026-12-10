import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { useNav } from '../nav.jsx';
import { TopBar, Button, Icon, Chip, useToast } from '../ui.jsx';
import { iso, fromIso, DAY, fmtDate, addMonthClamped, daysBetween } from '../lib.js';
import { byId, familyList, RECIPES, itemKey, isDinner } from '../data/recipes.js';
import { timeText } from '../data/explore.js';
import { PALS, PalArt, palOf } from '../pals.jsx';

// Kitchen assistant (v17, voice in v17.1): talk or type, and it plans the week from Yndarena's recipes and the family recipes.
// It proposes; the plan changes only when the person taps "Use this plan". 15 messages a week per Home, back on
// Sunday (owner, 2026-12-07: a cap of about 2x average use). In this preview the count lives in the app; the real
// service counts on the server, per account, with a monthly cost ceiling behind it.
export const WEEKLY_MESSAGES = 15;

// v20 (2026-12-09): when the assistant can't answer (no connection, service down), the app still answers the
// simplest question itself: dinners that use what the person named. No AI, just the recipe library.
const STOP = new Set(['what', 'can', 'make', 'have', 'with', 'tonight', 'dinner', 'dinners', 'something', 'some', 'and', 'the', 'for', 'this', 'week', 'quick', 'need', 'got', 'any', 'using', 'use', 'left', 'want']);
export function localMatches(text, limit = 3) {
  const t = text.toLowerCase();
  const words = [...new Set(t.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map(itemKey))];
  const veg = /\bvegan\b/.test(t) ? ['vegan'] : /vegetarian|meatless/.test(t) ? ['vegetarian', 'vegan'] : null;
  const quick = /quick|fast|tonight|20 min|30 min/.test(t);
  if (!words.length && !veg) return [];
  return [...RECIPES.filter(isDinner), ...familyList()]
    .filter((r) => !veg || veg.includes(r.diet))
    .map((r) => {
      const hay = [r.name, ...r.ing.map((x) => x[2])].map((x) => x.toLowerCase()).join(' | ');
      const keys = hay.split(/[^a-z]+/).map(itemKey);
      const score = words.filter((w) => keys.includes(w)).length;
      return { r, score };
    })
    .filter((x) => x.score > 0 || (veg && !words.length))
    .sort((a, b) => b.score - a.score || (quick ? (a.r.time || 99) - (b.r.time || 99) : 0))
    .slice(0, limit).map((x) => x.r);
}
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const STARTERS = [
  'Four quick dinners this week, no fish',
  'I have chicken and rice. What can I make tonight?',
  'Something vegetarian for Thursday',
  'Plan the weekend for 6 people',
];
const ERRORS = {
  not_configured: 'Your kitchen assistant isn’t connected in this preview yet.',
  busy: 'Your kitchen assistant is busy. Try again in a minute.',
  too_long: 'That message is long. Try a shorter one.',
  voice_not_configured: 'Voice isn’t connected in this preview yet. You can type instead.',
  mic_denied: 'Allow the microphone to talk to your kitchen assistant.',
};
const VOICE_MAX = 30; // seconds per spoken message (owner, 2026-12-07)
const canRecord = () => typeof window !== 'undefined' && !!window.MediaRecorder && !!navigator.mediaDevices?.getUserMedia;
const pickType = () => ['audio/webm', 'audio/mp4', 'audio/ogg'].find((t) => window.MediaRecorder.isTypeSupported?.(t)) || '';
const clock = (s) => `0:${String(s).padStart(2, '0')}`;

// Access (v19, owner 2026-12-08): every new account gets the assistant for 12 months, no code. After that it is a
// subscription through the App Store or Google Play. Everything else in the app stays free.
export const INCLUDED_MONTHS = 12;
export const PLANS = {
  year: { price: '$19.99', per: 'a year', note: 'About $1.67 a month', tag: 'Best value' },
  month: { price: '$1.99', per: 'a month' },
};
export function aiAccess(account, user, today) {
  const c = account?.createdAt ? new Date(account.createdAt) : today;
  const until = addMonthClamped(new Date(Date.UTC(c.getUTCFullYear(), c.getUTCMonth(), c.getUTCDate())), INCLUDED_MONTHS);
  const sub = user?.aiSub || null;
  const daysLeft = daysBetween(today, until);
  const included = daysLeft >= 0;
  return { until, untilText: fmtDate(until, true), sub, included, daysLeft, active: !!sub || included, endingSoon: !sub && included && daysLeft <= 30 };
}

// v21 (2026-12-09, owner): each Home names its own kitchen helper before the first chat. The name is theirs;
// in the app chrome and marketing it stays "your kitchen helper". It is still disclosed as an AI helper.
// The generic name, used until the Home names it and wherever the brand speaks about it.
export const HELPER = 'kitchen assistant';
export const HELPER_SUGGESTIONS = ['Basil', 'Juniper', 'Olive', 'Sage', 'Hazel'];
export const helperName = (user) => user?.helper?.name || null;
const cleanName = (t) => t.replace(/[^\p{L}\p{N} '.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);

function NameHelper({ current, onDone }) {
  const { user, updateUser } = useStore();
  const [pal, setPal] = useState(user.helper?.pal || null);
  const [name, setName] = useState(current || '');
  const n = cleanName(name);
  const pick = (k) => { const was = palOf(pal); setPal(k); if (!n || (was && n === was.name)) setName(palOf(k).name); };
  const save = (v) => { const x = cleanName(v); if (!x || !pal) return; updateUser((u) => { u.helper = { ...(u.helper || {}), name: x, pal, namedAt: new Date().toISOString() }; }); onDone(x); };
  return (
    <section className="ai-intro ai-name">
      <h1 className="ai-hello">{current ? 'Your kitchen companion' : 'Pick who helps in your kitchen.'}</h1>
      <p className="body">It plans your meals, swaps a day when plans change and keeps your list in order.</p>
      <div className="pal-grid" role="radiogroup" aria-label="Kitchen companions">
        {PALS.map((p) => (
          <button key={p.key} role="radio" aria-checked={pal === p.key} className={'pal-opt' + (pal === p.key ? ' is-on' : '')} onClick={() => pick(p.key)}>
            <PalArt pal={p.key} happy={pal === p.key} size={64} />
            <span>{p.label}</span>
          </button>
        ))}
      </div>
      {pal && <>
        <label className="kicker" htmlFor="pal-name" style={{ display: 'block', marginTop: 18 }}>Its name</label>
        <input id="pal-name" className="input ai-name-input" value={name} maxLength={16} placeholder="Type a name"
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save(name)} />
        <div className="ai-starters" style={{ marginTop: 0 }}>
          {[palOf(pal).name, ...HELPER_SUGGESTIONS.filter((x) => x !== palOf(pal).name)].slice(0, 4).map((x) => <Chip key={x} active={n === x} onClick={() => setName(x)}>{x}</Chip>)}
        </div>
      </>}
      <Button block disabled={!n || !pal} onClick={() => save(name)} style={{ marginTop: 18 }}>{!pal ? 'Pick one' : n ? `Say hi to ${n}` : 'Give it a name'}</Button>
      <p className="small muted" style={{ marginTop: 10 }}>You can change both any time.</p>
    </section>
  );
}

const weekStart = (today) => iso(new Date(today.getTime() - today.getUTCDay() * DAY));
export function aiOf(user, today) {
  const ai = user.ai || {};
  // A new week starts a new conversation: the allowance comes back and each message stays cheap.
  return ai.week === weekStart(today) ? ai : { week: weekStart(today), used: 0, messages: [] };
}

export default function Assistant({ params = {} }) {
  const { user, updateUser, today, account } = useStore();
  const nav = useNav();
  const toast = useToast();
  const ai = aiOf(user, today);
  const access = aiAccess(account, user, today);
  const left = access.active ? Math.max(0, WEEKLY_MESSAGES - ai.used) : 0;
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fallback, setFallback] = useState(null);
  const end = useRef(null);
  const [voice, setVoice] = useState(null); // null | 'recording' | 'transcribing'
  const [secs, setSecs] = useState(0);
  const rec = useRef(null);
  const name = helperName(user);
  const [naming, setNaming] = useState(!name || !user.helper?.pal);
  useEffect(() => () => { const r = rec.current; if (r) { clearInterval(r.timer); r.stream.getTracks().forEach((t) => t.stop()); } }, []);

  // Voice: record up to 30 s, transcribe, put the words in the box to check before sending.
  const startVoice = async () => {
    if (voice || busy || !left) return;
    setError(null);
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { setError(ERRORS.mic_denied); return; }
    const type = pickType();
    const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const parts = []; const t0 = Date.now();
    mr.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    mr.onstop = async () => {
      clearInterval(rec.current?.timer); stream.getTracks().forEach((t) => t.stop()); rec.current = null;
      const seconds = Math.min(VOICE_MAX, Math.max(1, Math.round((Date.now() - t0) / 1000)));
      const blob = new Blob(parts, { type: mr.mimeType || type || 'audio/webm' });
      if (seconds < 1 || !blob.size) { setVoice(null); return; }
      setVoice('transcribing');
      try {
        const r = await fetch('/api/transcribe', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'x-audio-type': blob.type }, body: blob });
        const out = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(out.error || 'failed');
        if (out.text) setText((t) => (t ? t + ' ' : '') + out.text);
        else setError('I didn’t catch that. Try again a little closer.');
        // About $0.003 a minute, recorded with the chat's own cost.
        updateUser((u) => { const a = aiOf(u, today); a.cost = (a.cost || 0) + seconds / 60 * 0.003; a.voiceSecs = (a.voiceSecs || 0) + seconds; u.ai = a; });
      } catch (e) { setError(ERRORS[e.message] || 'That didn’t go through. Try again.'); }
      setVoice(null);
    };
    mr.start();
    setSecs(0); setVoice('recording');
    const timer = setInterval(() => {
      const s2 = Math.floor((Date.now() - t0) / 1000);
      setSecs(s2);
      if (s2 >= VOICE_MAX && mr.state === 'recording') mr.stop();
    }, 250);
    rec.current = { mr, stream, timer };
  };
  // Opened from a card: a starter is sent at once, or the mic opens.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || naming) return; opened.current = true;
    if (!access.active) return;
    if (params.ask) send(params.ask);
    else if (params.voice && canRecord()) startVoice();
  }, [naming]); // eslint-disable-line react-hooks/exhaustive-deps
  const stopVoice = () => { const r = rec.current; if (r && r.mr.state === 'recording') r.mr.stop(); };
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [ai.messages.length, busy]);

  const send = async (raw) => {
    const content = raw.trim();
    if (!content || busy || !left) return;
    setError(null); setFallback(null); setBusy(true); setText('');
    const history = [...ai.messages.map(({ role, content: c }) => ({ role, content: c })), { role: 'user', content }];
    updateUser((u) => { const a = aiOf(u, today); a.messages = [...a.messages, { role: 'user', content }]; u.ai = a; });
    const cook = user.cook || {};
    const context = {
      today: iso(today),
      helperName: helperName(user),
      prefs: cook.prefs || null,
      plan: cook.plan?.days?.filter((d) => d.date >= iso(today)) || [],
      family: familyList().map((f) => ({ id: f.id, name: f.name, time: f.time, ing: f.lines, contains: f.contains, checked: f.checked })),
    };
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history, context }) });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(out.error || 'failed');
      // Only an answer counts against the week: a failed send is given back.
      updateUser((u) => { const a = aiOf(u, today); a.used += 1; a.messages = [...a.messages, { role: 'assistant', content: out.reply, proposal: out.proposal || null }]; a.cost = (a.cost || 0) + (out.usage?.cost_usd || 0); u.ai = a; });
    } catch (e) {
      updateUser((u) => { const a = aiOf(u, today); a.messages = a.messages.slice(0, -1); u.ai = a; });
      setText(content);
      setError(ERRORS[e.message] || 'That didn’t go through. Try again.');
      setFallback(localMatches(content));
    } finally { setBusy(false); }
  };

  const usePlan = (idx, p) => {
    updateUser((u) => {
      u.cook = u.cook || {};
      u.cook.prefs = { ...(u.cook.prefs || {}), people: p.people };
      u.cook.plan = { seed: Date.now(), createdAt: iso(today), by: 'assistant', days: p.days.map(({ date, id }) => ({ date, id })) };
      u.cook.have = {}; u.cook.removed = {};
      const a = aiOf(u, today); a.messages = a.messages.map((m, i) => (i === idx ? { ...m, used: true } : m)); u.ai = a;
    });
    toast(`${p.days.length} ${p.days.length === 1 ? 'dinner' : 'dinners'} planned.`);
  };

  return (
    <div className="ai">
      <TopBar title={name || 'Your kitchen assistant'} right={name && !naming && access.active ? <button className="link" onClick={() => setNaming(true)}>Change</button> : null} />
      <div className="ai-feed pad">
        {!access.active && <Plans access={access} onBack={() => nav.pop()} />}
        {access.active && naming && <NameHelper current={name} onDone={(x) => { setNaming(false); toast(name ? `${x} it is.` : `Nice to meet you. I'm ${x}.`); }} />}
        {access.active && !naming && access.endingSoon && (
          <p className="ai-ending" role="note">Your included year of {name || 'your kitchen assistant'} runs until {access.untilText}. After that, you can keep it for {PLANS.year.price} {PLANS.year.per}.</p>
        )}
        {access.active && !naming && ai.messages.length === 0 && (
          <section className="ai-intro">
            <span className="ai-mark" aria-hidden="true"><PalArt size={30} /></span>
            <h1 className="ai-hello">Hi, I’m {name}. Tell me how your week looks.</h1>
            <p className="body">I plan with Yndarena’s dinners and your family recipes, and you choose what to keep. Your shopping list follows the plan.</p>
            <p className="small muted">{name} uses AI. Check allergens and labels yourself.</p>
            <div className="ai-starters">
              {STARTERS.map((s) => <Chip key={s} onClick={() => send(s)}>{s}</Chip>)}
            </div>
          </section>
        )}
        {ai.messages.map((m, i) => (
          <div key={i} className={'ai-msg is-' + m.role}>
            <div className="ai-bubble">{m.content}</div>
            {m.proposal && <Proposal p={m.proposal} used={m.used} onUse={() => usePlan(i, m.proposal)} onList={() => nav.switchTab('groceries')} />}
          </div>
        ))}
        {busy && <div className="ai-msg is-assistant"><div className="ai-bubble ai-typing" aria-label="Planning"><span /><span /><span /></div></div>}
        {error && <p className="small ai-error" role="alert">{error}</p>}
        {fallback && (
          <div className="ai-fallback">
            <div className="eyebrow">{fallback.length ? 'Meanwhile, from your dinners' : 'Meanwhile'}</div>
            {fallback.map((r) => (
              <button key={r.id} className="cook-row" onClick={() => nav.push('recipe', { id: r.id, people: user.cook?.prefs?.people || 4 })}>
                <span className={'cook-dot is-' + r.diet} aria-hidden="true" />
                <span className="grow"><span className="cook-row-t">{r.name}</span><span className="cook-row-s">{r.family ? 'Family recipe' : timeText(r)}</span></span>
                <Icon name="chevron" size={16} />
              </button>
            ))}
            <button className="link" style={{ marginTop: 10 }} onClick={() => nav.push(fallback.length ? 'recipes' : 'cook-setup')}>{fallback.length ? 'See all dinners' : 'Plan by hand'}</button>
          </div>
        )}
        <div ref={end} />
      </div>
      {access.active && !naming && <div className="ai-compose">
        {left > 0 ? (
          <form className="ai-input" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            {voice ? (
              <div className={'ai-voice is-' + voice} role="status" aria-live="polite">
                {voice === 'recording'
                  ? <><span className="ai-rec-dot" aria-hidden="true" /><span>Listening</span><span className="ai-rec-time">{clock(secs)} / {clock(VOICE_MAX)}</span></>
                  : <span>Writing down what you said</span>}
              </div>
            ) : (
              <textarea rows={1} value={text} maxLength={600} placeholder={canRecord() ? 'Type or tap the mic' : 'Ask for a plan or a change'} aria-label={`Message ${name || 'your kitchen assistant'}`}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text); } }} />
            )}
            {voice === 'recording'
              ? <button type="button" className="ai-send is-stop" onClick={stopVoice} aria-label="Stop and write it down"><Icon name="stop" size={18} fill="currentColor" /></button>
              : !text.trim() && canRecord()
                ? <button type="button" className="ai-send is-mic" onClick={startVoice} disabled={busy || voice === 'transcribing'} aria-label={`Talk to ${name || 'your kitchen assistant'}`}><Icon name="mic" size={21} /></button>
                : <button type="submit" className="ai-send" disabled={!text.trim() || busy || !!voice} aria-label="Send"><Icon name="send" size={20} /></button>}
          </form>
        ) : (
          <p className="body ai-limit">You’ve used this week’s planning chats. They come back Sunday. You can still plan your week by hand.</p>
        )}
        <p className="small muted ai-left">{left > 0 ? `${left} of ${WEEKLY_MESSAGES} messages left this week` : <button className="link" onClick={() => nav.push('cook-setup')}>Plan by hand</button>}</p>
        <p className="small muted ai-until">{access.sub ? `Your ${access.sub.plan === 'year' ? 'yearly' : 'monthly'} plan` : `Included until ${access.untilText}`}</p>
      </div>}
    </div>
  );
}

// After the included year: the store's own subscription. In this preview nothing is charged.
function Plans({ access, onBack }) {
  const { updateUser, today } = useStore();
  const toast = useToast();
  const [pick, setPick] = useState('year');
  const subscribe = () => {
    updateUser((u) => { u.aiSub = { plan: pick, since: iso(today) }; });
    toast('Preview: nothing was charged. In the app this opens the App Store or Google Play.');
  };
  return (
    <section className="ai-plans" aria-label="Keep your kitchen assistant">
      <span className="ai-mark" aria-hidden="true"><PalArt size={30} /></span>
      <h1 className="ai-hello">Keep your kitchen assistant.</h1>
      <p className="body">Your included year ended on {access.untilText}. Everything else stays free: your care plan, dinners, family recipes, gifts and gatherings.</p>
      <div className="ai-plan-opts" role="radiogroup" aria-label="Plans">
        {Object.entries(PLANS).map(([k, p]) => (
          <button key={k} role="radio" aria-checked={pick === k} className={'ai-plan-opt' + (pick === k ? ' is-on' : '')} onClick={() => setPick(k)}>
            <span className="ai-plan-radio" aria-hidden="true" />
            <span className="grow"><span className="ai-plan-price">{p.price} <small>{p.per}</small></span>{p.note && <span className="small">{p.note}</span>}</span>
            {p.tag && <span className="ai-plan-tag">{p.tag}</span>}
          </button>
        ))}
      </div>
      <Button block onClick={subscribe}>Continue</Button>
      <Button block variant="text" onClick={onBack}>Not now</Button>
      <p className="small muted" style={{ textAlign: 'center' }}>Renews automatically. Cancel anytime in your App Store or Google Play settings.</p>
    </section>
  );
}

function Proposal({ p, used, onUse, onList }) {
  return (
    <div className="ai-plan">
      <div className="eyebrow">Proposed plan · {p.people} {p.people === 1 ? 'person' : 'people'}</div>
      <ul>
        {p.days.map((d) => {
          const r = byId(d.id); const date = fromIso(d.date);
          return (
            <li key={d.date}>
              <span className="ai-plan-day">{DOW[date.getUTCDay()]} {date.getUTCDate()}</span>
              <span className="ai-plan-name">{r ? r.name : 'Not available'}{r?.time ? <small>{timeText(r)}</small> : null}</span>
            </li>
          );
        })}
      </ul>
      {used
        ? <Button block variant="ghost" icon="list" onClick={onList}>In your week · Shopping list</Button>
        : <Button block onClick={onUse}>Use this plan</Button>}
    </div>
  );
}

// The assistant's front door, on the Home and at the top of Cook (owner, 2026-12-07: give it real prominence).
const HOME_STARTERS = ['Plan four quick dinners', 'I have chicken and rice'];
export function AssistantCard({ planned = false }) {
  const { user, today, account } = useStore();
  const nav = useNav();
  const left = Math.max(0, WEEKLY_MESSAGES - aiOf(user, today).used);
  const access = aiAccess(account, user, today);
  const open = (params = {}) => nav.switchTab('cook', { name: 'assistant', params: { ...params, t: Date.now() } });
  const name = helperName(user);
  const label = name ? `${name} · your kitchen assistant` : 'Your kitchen assistant';
  if (!access.active) return (
    <section className="ai-card is-ended" aria-label={label}>
      <div className="ai-card-top">
        <span className="ai-mark" aria-hidden="true"><PalArt size={28} /></span>
        <span className="eyebrow">{label}</span>
      </div>
      <h2 className="ai-card-title">Keep planning with {name || 'your kitchen assistant'}.</h2>
      <p className="ai-card-sub">Your included year ended on {access.untilText}. Keep it for {PLANS.year.price} {PLANS.year.per}, or plan by hand for free.</p>
      <Button block onClick={() => open()}>See plans</Button>
    </section>
  );
  return (
    <section className="ai-card" aria-label={label}>
      <div className="ai-card-top">
        <span className="ai-mark" aria-hidden="true"><PalArt size={28} /></span>
        <span className="eyebrow">{label}</span>
      </div>
      <h2 className="ai-card-title">{planned ? 'Want to change something?' : 'What’s for dinner this week?'}</h2>
      <p className="ai-card-sub">{planned ? 'Swap a night, make it quicker, or plan next week. Just say it.' : (name ? `Say it or type it. ${name} plans from Yndarena’s dinners and your family recipes, and your shopping list follows.` : 'Name your kitchen assistant, then say it or type it. It plans from Yndarena’s dinners and your family recipes.')}</p>
      <div className="ai-card-ask">
        <button className="ai-card-field" onClick={() => open()}>{planned ? 'Ask for a change' : 'Ask for a plan'}</button>
        <button className="ai-card-mic" onClick={() => open({ voice: true })} aria-label={`Talk to ${name || 'your kitchen assistant'}`}><Icon name="mic" size={22} /></button>
      </div>
      {!planned && left > 0 && (
        <div className="ai-card-chips">
          {HOME_STARTERS.map((q) => <button key={q} className="ai-card-chip" onClick={() => open({ ask: q })}>{q}</button>)}
        </div>
      )}
      {!access.sub && <p className="ai-card-until">{access.endingSoon ? `Included until ${access.untilText}. ${access.daysLeft} ${access.daysLeft === 1 ? 'day' : 'days'} left.` : `Included until ${access.untilText}`}</p>}
    </section>
  );
}
