import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { TopBar, Button, Icon, useToast, DemoNote } from '../ui.jsx';
import { CATEGORIES, CATALOG, EXTRAS, TIER, notifyOf, plan, whenLabel } from '../notify.js';
import { pushSupport, askPermission, showTest } from '../push.js';
import { DAY } from '../lib.js';

// Your Home → Notifications: one switch per kind, the quiet hours, and what is coming in the next two weeks.
export default function Notifications() {
  const { user, updateUser, today, email } = useStore();
  const toast = useToast();
  const n = notifyOf(user);
  const [showAll, setShowAll] = useState(false);
  const now = today.getTime() + (Date.now() % DAY);
  const { kept } = useMemo(() => plan(user, today, email, now), [user, today, email]); // eslint-disable-line react-hooks/exhaustive-deps
  const support = pushSupport();
  const set = (fn) => updateUser((u) => { u.notify = notifyOf(u); fn(u.notify); });

  const turnOn = async () => {
    const r = await askPermission();
    set((x) => { x.asked = true; x.permission = r; });
    if (r === 'granted') toast('Notifications are on.');
    else if (r === 'ios-install') toast('On iPhone, add the app to your Home Screen first.');
    else if (r === 'denied') toast('Blocked in your phone settings.');
    else toast('Not available in this browser.');
  };
  const test = async () => {
    const first = kept[0];
    const ok = await showTest(first?.title || 'Yndarena', first?.body || 'This is how a reminder looks.', first?.route);
    toast(ok ? 'Sent a test to this device.' : 'Turn notifications on first.');
  };

  return (
    <>
      <TopBar title="Notifications" />
      <div className="pad notif">
        <section className="notif-device">
          {support.permission === 'granted' || n.permission === 'granted' ? (
            <>
              <div className="row-between"><span>On for this phone</span><Icon name="check" size={18} /></div>
              <Button small variant="ghost" style={{ marginTop: 12 }} onClick={test}>Send a test</Button>
            </>
          ) : support.why === 'ios-install' ? (
            <>
              <p className="body" style={{ margin: 0 }}>On iPhone, notifications work once Yndarena is on your Home Screen.</p>
              <ol className="notif-steps"><li>Tap Share <Icon name="share" size={14} /> in Safari</li><li>Add to Home Screen</li><li>Open Yndarena from there and turn notifications on</li></ol>
            </>
          ) : (
            <>
              <p className="body" style={{ margin: '0 0 12px' }}>Get a nudge on cooking nights, when a water test is due and before the dates that matter.</p>
              <Button block onClick={turnOn}>Turn on notifications</Button>
            </>
          )}
        </section>

        <section className="notif-cats" aria-label="What to get">
          {CATEGORIES.map((c) => (
            <button key={c.id} className="list-row" role="switch" aria-checked={n.cats[c.id]} onClick={() => set((x) => { x.cats[c.id] = !x.cats[c.id]; })}>
              <div className="grow"><div>{c.label}</div><div className="sub">{c.sub}</div></div>
              <span className={'switch' + (n.cats[c.id] ? ' is-on' : '')} />
            </button>
          ))}
          <p className="small muted" style={{ marginTop: 10 }}>At most one a day and four a week. Never between 9 PM and 8 AM. Gatherings aside, because someone is counting on them.</p>
        </section>

        <section className="notif-cats" aria-label="Extra reminders">
          <div className="section-label"><span>Extra reminders · off unless you want them</span></div>
          {EXTRAS.map(([id, label, sub]) => (
            <button key={id} className="list-row" role="switch" aria-checked={!!n.extras[id]} onClick={() => set((x) => { x.extras = { ...x.extras, [id]: !x.extras[id] }; })}>
              <div className="grow"><div>{label}</div><div className="sub">{sub}</div></div>
              <span className={'switch' + (n.extras[id] ? ' is-on' : '')} />
            </button>
          ))}
        </section>

        <section className="notif-next" aria-label="Coming up">
          <div className="section-label"><span>Coming up</span></div>
          {kept.length === 0 && <p className="small muted">Nothing in the next two weeks.</p>}
          <ul className="notif-list">
            {(showAll ? kept : kept.slice(0, 6)).map((x) => (
              <li key={x.key}>
                <span className="notif-when">{whenLabel(x.at, today)}</span>
                <span className="notif-t">{x.title}</span>
                <span className="notif-b">{x.body}</span>
              </li>
            ))}
          </ul>
          {kept.length > 6 && <button className="link" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show less' : `Show all ${kept.length}`}</button>}
        </section>
        <DemoNote keep>Preview: the list is worked out from your plan, care and dates. Nothing is sent from a server yet.</DemoNote>
      </div>
    </>
  );
}

// The full catalog, for the review panel.
export function NotificationCatalog() {
  return (
    <ul className="notif-catalog">
      {[...CATALOG].sort((a, b) => (TIER[a.id] || 9) - (TIER[b.id] || 9)).map((c) => <li key={c.id}><strong>{c.title}</strong><span>{c.body}</span><em>{TIER[c.id] === 1 ? 'Priority 1, always' : Math.floor(TIER[c.id]) === 2 ? 'Priority 2, on by default' : TIER[c.id] === 3 ? 'Extra, off by default' : 'In the app only, never pushed'} · {c.when}</em></li>)}
    </ul>
  );
}
