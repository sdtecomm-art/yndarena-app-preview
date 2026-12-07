import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { useNav } from '../nav.jsx';
import { TopBar, Button, Icon, Chip, useToast } from '../ui.jsx';
import { iso, fromIso, DAY } from '../lib.js';
import { byId, familyList } from '../data/recipes.js';

// Kitchen assistant (v17): talk, and it plans the week from Yndarena's recipes and the family recipes.
// It proposes; the plan changes only when the person taps "Use this plan". 15 messages a week per Home, back on
// Sunday (owner, 2026-12-07: a cap of about 2x average use). In this preview the count lives in the app; the real
// service counts on the server, per account, with a monthly cost ceiling behind it.
export const WEEKLY_MESSAGES = 15;
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const STARTERS = [
  'Four quick dinners this week, no fish',
  'I have chicken and rice. What can I make tonight?',
  'Something vegetarian for Thursday',
  'Plan the weekend for 6 people',
];
const ERRORS = {
  not_configured: 'The assistant isn’t connected in this preview yet.',
  busy: 'The assistant is busy. Try again in a minute.',
  too_long: 'That message is long. Try a shorter one.',
};

const weekStart = (today) => iso(new Date(today.getTime() - today.getUTCDay() * DAY));
export function aiOf(user, today) {
  const ai = user.ai || {};
  // A new week starts a new conversation: the allowance comes back and each message stays cheap.
  return ai.week === weekStart(today) ? ai : { week: weekStart(today), used: 0, messages: [] };
}

export default function Assistant() {
  const { user, updateUser, today } = useStore();
  const nav = useNav();
  const toast = useToast();
  const ai = aiOf(user, today);
  const left = Math.max(0, WEEKLY_MESSAGES - ai.used);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [ai.messages.length, busy]);

  const send = async (raw) => {
    const content = raw.trim();
    if (!content || busy || !left) return;
    setError(null); setBusy(true); setText('');
    const history = [...ai.messages.map(({ role, content: c }) => ({ role, content: c })), { role: 'user', content }];
    updateUser((u) => { const a = aiOf(u, today); a.messages = [...a.messages, { role: 'user', content }]; u.ai = a; });
    const cook = user.cook || {};
    const context = {
      today: iso(today),
      prefs: cook.prefs || null,
      plan: cook.plan?.days?.filter((d) => d.date >= iso(today)) || [],
      family: familyList().map((f) => ({ id: f.id, name: f.name, time: f.time, ing: f.lines })),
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
    } finally { setBusy(false); }
  };

  const usePlan = (idx, p) => {
    updateUser((u) => {
      u.cook = u.cook || {};
      u.cook.prefs = { ...(u.cook.prefs || {}), people: p.people };
      u.cook.plan = { seed: Date.now(), createdAt: iso(today), by: 'assistant', days: p.days.map(({ date, id }) => ({ date, id })) };
      u.cook.have = {};
      const a = aiOf(u, today); a.messages = a.messages.map((m, i) => (i === idx ? { ...m, used: true } : m)); u.ai = a;
    });
    toast(`${p.days.length} ${p.days.length === 1 ? 'dinner' : 'dinners'} planned.`);
  };

  return (
    <div className="ai">
      <TopBar title="Kitchen assistant" />
      <div className="ai-feed pad">
        {ai.messages.length === 0 && (
          <section className="ai-intro">
            <span className="ai-mark" aria-hidden="true"><Icon name="spark" size={22} /></span>
            <h1 className="ai-hello">Tell me how your week looks.</h1>
            <p className="body">I plan with Yndarena’s dinners and your family recipes, and you choose what to keep. Your shopping list follows the plan.</p>
            <div className="ai-starters">
              {STARTERS.map((s) => <Chip key={s} onClick={() => send(s)}>{s}</Chip>)}
            </div>
          </section>
        )}
        {ai.messages.map((m, i) => (
          <div key={i} className={'ai-msg is-' + m.role}>
            <div className="ai-bubble">{m.content}</div>
            {m.proposal && <Proposal p={m.proposal} used={m.used} onUse={() => usePlan(i, m.proposal)} onList={() => nav.push('shopping')} />}
          </div>
        ))}
        {busy && <div className="ai-msg is-assistant"><div className="ai-bubble ai-typing" aria-label="Planning"><span /><span /><span /></div></div>}
        {error && <p className="small ai-error" role="alert">{error}</p>}
        <div ref={end} />
      </div>
      <div className="ai-compose">
        {left > 0 ? (
          <form className="ai-input" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <textarea rows={1} value={text} maxLength={600} placeholder="Ask for a plan or a change" aria-label="Message the kitchen assistant"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text); } }} />
            <button type="submit" className="ai-send" disabled={!text.trim() || busy} aria-label="Send"><Icon name="send" size={20} /></button>
          </form>
        ) : (
          <p className="body ai-limit">You’ve used this week’s planning chats. They come back Sunday. You can still plan your week by hand.</p>
        )}
        <p className="small muted ai-left">{left > 0 ? `${left} of ${WEEKLY_MESSAGES} messages left this week` : <button className="link" onClick={() => nav.push('cook-setup')}>Plan by hand</button>}</p>
      </div>
    </div>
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
              <span className="ai-plan-name">{r ? r.name : 'Not available'}{r?.time ? <small>{r.time} min</small> : null}</span>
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
