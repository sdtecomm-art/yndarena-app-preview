import { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { useNav } from '../nav.jsx';
import { Icon, Art, hasArt } from '../ui.jsx';
import { activePlan, cookOf, showCookWeek } from './Cook.jsx';

// v25 (owner, 2026-12-10): a "Get started" checklist on Home, as in ReciMe's "Let's get cooking", with a progress ring.
// It folds open and closed and crosses items out as they get done. v26.3 (owner): no Hide. When all four are done it
// says so, and only then can it be closed for good.
export function GettingStarted({ openProfile }) {
  const { user, today, updateUser } = useStore();
  const nav = useNav();
  const steps = [
    { k: 'pic', t: 'Pick your Home’s picture', done: !!user.avatar, go: openProfile },
    { k: 'test', t: 'Take the board care test', done: !!user.care?.test, go: () => nav.switchTab('care', { name: 'care-test', params: {} }) },
    { k: 'plan', t: 'Plan your week', done: !!cookOf(user).plan?.days?.length || !!activePlan(user, today), go: () => { showCookWeek(); nav.switchTab('cook'); } },
    { k: 'cook', t: 'Cook your first meal', done: (cookOf(user).cooked || []).length > 0, go: () => nav.switchTab('cook') },
  ];
  const n = steps.filter((s) => s.done).length;
  const [open, setOpen] = useState(n < 2 || n === steps.length);
  const [shown, setShown] = useState(0);
  useEffect(() => { const t = setTimeout(() => setShown(n), 60); return () => clearTimeout(t); }, [n]);
  const all = n === steps.length;
  if (user.startedClosed) return null;
  const R = 20, C = 2 * Math.PI * R;
  return (
    <section className="pad gs">
      <div className="gs-card">
        <button className="gs-head" onClick={() => setOpen(!open)} aria-expanded={open}>
          <svg className="gs-ring" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r={R} className="gs-ring-bg" />
            <circle cx="24" cy="24" r={R} className="gs-ring-fg" strokeDasharray={C} strokeDashoffset={C * (1 - shown / steps.length)} />
            {!hasArt('getting-started') && <text x="24" y="28.5" textAnchor="middle">{n}/{steps.length}</text>}
          </svg>
          {hasArt('getting-started') && <Art name="getting-started" size={28} className="gs-art art-pop" />}
          <span className="grow">
            <span className="gs-script">{all ? 'You’re all set' : 'Let’s get started'}</span>
            <span className="gs-sub">{all ? 'All tasks complete' : `${n} of ${steps.length} done`}</span>
          </span>
          <Icon name="chevron" size={18} className={'gs-chev' + (open ? ' is-open' : '')} />
        </button>
        <div className={'gs-body' + (open ? ' is-open' : '')}>
          <div>
            {steps.map((s, i) => (
              <button key={s.k} className={'gs-step' + (s.done ? ' is-done' : '')} style={{ '--i': i }} onClick={s.done ? undefined : s.go} disabled={s.done}>
                <span className="gs-box">{s.done && <Icon name="check" size={13} stroke={2.4} />}</span>
                <span className="gs-t">{s.t}</span>
                {!s.done && <Icon name="chevron" size={16} />}
              </button>
            ))}
            {all && <button className="link gs-hide" onClick={() => updateUser((u) => { u.startedClosed = true; })}>Done, remove this</button>}
          </div>
        </div>
      </div>
    </section>
  );
}

// v25 (owner, 2026-12-10): widgets are shown as coming with the native app (App Store, Google Play). Not functional.
export function WidgetsSoon() {
  const art = (n, alt) => (hasArt(n) ? <Art name={n} size={34} /> : alt);
  return (
    <div className="pad section">
      <div className="row-between">
        <div className="kicker art-h">{hasArt('widgets-phone') && <Art name="widgets-phone" size={30} className="art-float" />}Home screen widgets</div>
        <span className="soon-chip">Coming soon</span>
      </div>
      <div className="wg-row" aria-hidden="true">
        <div className="wg wg-big">
          <div className="wg-k">Tonight</div>
          <div className="wg-t">Fish tacos</div>
          <div className="wg-s">30 min · prep on the V board</div>
        </div>
        <div className="wg-col">
          <div className="wg">{art(hasArt('groceries') ? 'groceries' : 'cook', <Icon name="bag" size={20} />)}<div><div className="wg-k">Groceries</div><div className="wg-s">12 to buy</div></div></div>
          <div className="wg">{art(hasArt('water-test') ? 'water-test' : 'board-oiling', <Icon name="drop" size={20} />)}<div><div className="wg-k">Water test</div><div className="wg-s">In 4 days</div></div></div>
        </div>
      </div>
      <p className="small" style={{ margin: '10px 0 0' }}>Tonight’s dinner, your grocery list and the next water test, right on your phone’s home screen. Widgets arrive with the Yndarena app on the App Store and Google Play.</p>
    </div>
  );
}
