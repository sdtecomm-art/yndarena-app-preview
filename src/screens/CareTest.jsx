// v24 (owner, 2026-12-10): "Your board care rhythm". A short test sets how often the Home does the water test,
// in place of choosing Frequent, Regular or Occasional by hand. No way to skip it: the only alternative is to set
// your own number of days on the result. Ranges follow Yndarena's printed care guide.
import { useState } from 'react';
import { useNav } from '../nav.jsx';
import { useStore } from '../store.jsx';
import { TopBar, Button, Art, useToast } from '../ui.jsx';
import { PalArt } from '../pals.jsx';
import { BOARDS } from '../data/recipes.js';
import { CARE_USAGE, iso, fmtDate, addUsageInterval } from '../lib.js';

const QS = [
  { k: 'days', q: 'How many days a week do you cook at home?', opts: [['0–2 days', 0], ['3–4 days', 1], ['5–7 days', 2]] },
  { k: 'use', q: 'What do you use your boards for most?', opts: [['Mostly for serving', 0], ['Cutting on weekends', 1], ['Cutting most days', 2]] },
  { k: 'wash', q: 'How often are they washed?', opts: [['A few times a week', 0], ['After every use', 1]] },
  { k: 'air', q: 'What’s the air like in your home?', note: 'Heating and dry climates take moisture from the wood faster.', opts: [['Humid', 0], ['Dry', 1]] },
];
const BOARD_KEYS = ['m', 'v', 'c'];
const TIERS = ['frequent', 'regular', 'occasional'];
// 0–6 points. Cuts: 0–1 Occasional, 2–4 Regular, 5–6 Frequent.
export const tierOf = (pts) => (pts >= 5 ? 'frequent' : pts >= 2 ? 'regular' : 'occasional');
// The most used board takes the Home's rhythm; each next one, one step slower (never slower than Occasional).
export const boardTiers = (tier, rank) => rank.map((b, i) => ({ b, tier: TIERS[Math.min(TIERS.indexOf(tier) + i, 2)] }));
const WHY = {
  days: ['you cook 0 to 2 days a week', 'you cook 3 to 4 days a week', 'you cook 5 to 7 days a week'],
  use: ['your boards are mostly for serving', 'you cut on them on weekends', 'you cut on them most days'],
  wash: ['they’re washed a few times a week', 'they’re washed after every use'],
  air: ['the air at home is humid', 'the air at home is dry'],
};

export default function CareTest({ params = {} }) {
  const nav = useNav();
  const toast = useToast();
  const { user, updateUser, today } = useStore();
  const retake = !!params.retake;
  const [step, setStep] = useState(0); // 0 intro, 1..4 questions, 5 ranking, 6 result
  const [ans, setAns] = useState({});
  const [rank, setRank] = useState([]);
  const [own, setOwn] = useState(null); // null, or a number of days
  const pts = QS.reduce((s, x) => s + (ans[x.k] ?? 0), 0);
  const tier = tierOf(pts);
  const tiers = boardTiers(tier, rank);
  const why = QS.filter((x) => ans[x.k] > 0).sort((a, b) => ans[b.k] - ans[a.k]).slice(0, 2).map((x) => WHY[x.k][ans[x.k]]);

  const pick = (k, v) => { setAns((a) => ({ ...a, [k]: v })); setTimeout(() => setStep((s) => s + 1), 180); };
  const tapBoard = (b) => {
    const next = rank.includes(b) ? rank.filter((x) => x !== b) : [...rank, b];
    setRank(next);
    if (next.length === BOARD_KEYS.length) setTimeout(() => setStep(6), 350);
  };
  const back = () => (step === 0 ? nav.pop() : setStep(step === 6 ? 5 : step - 1));

  const done = () => {
    updateUser((u) => {
      const c = u.care;
      c.test = { at: iso(today), answers: ans, points: pts, tier, rank, boards: tiers };
      if (own) { c.usage = 'custom'; c.customDays = own; } else { c.usage = tier; delete c.customDays; }
      if (!retake && c.status !== 'active') { c.status = 'active'; c.startedAt = iso(today); }
    });
    toast(retake ? 'Your rhythm is updated.' : 'Your plan starts today.');
    nav.pop();
  };
  const startRef = retake && user.care.status === 'active' ? null : today;
  const nextDate = startRef ? fmtDate(own ? new Date(startRef.getTime() + own * 864e5) : addUsageInterval(startRef, tier)) : null;

  const progress = step >= 1 && step <= 5 ? step / 5 : step === 6 ? 1 : 0;
  return (
    <div className="ct">
      <TopBar title="Your board care rhythm" onBack={back} />
      {step > 0 && <div className="ct-progress" aria-hidden="true"><span style={{ width: `${progress * 100}%` }} /></div>}

      {step === 0 && (
        <section className="ct-body pad ct-intro">
          <div className="ct-mark">{user.avatar ? <PalArt size={88} /> : <Art name="care-calendar" size={80} />}</div>
          <h1 className="ct-q">{retake ? 'Let’s check your rhythm again.' : 'Let’s find your boards’ rhythm.'}</h1>
          <p className="body">Five quick questions, so your water test reminders fit how you use your boards.</p>
          <Button block onClick={() => setStep(1)} style={{ marginTop: 24 }}>Start</Button>
        </section>
      )}

      {step >= 1 && step <= 4 && (() => { const x = QS[step - 1]; return (
        <section className="ct-body pad" key={x.k}>
          <div className="kicker">Question {step} of 5</div>
          <h1 className="ct-q">{x.q}</h1>
          {x.note && <p className="small">{x.note}</p>}
          <div className="ct-opts" role="radiogroup" aria-label={x.q}>
            {x.opts.map(([t, v]) => (
              <button key={t} role="radio" aria-checked={ans[x.k] === v} className={'ct-opt' + (ans[x.k] === v ? ' is-on' : '')} onClick={() => pick(x.k, v)}>{t}</button>
            ))}
          </div>
        </section>
      ); })()}

      {step === 5 && (
        <section className="ct-body pad">
          <div className="kicker">Question 5 of 5</div>
          <h1 className="ct-q">Which board do you reach for most?</h1>
          <p className="small">Tap them in order, from most used to least.</p>
          <div className="ct-opts">
            {BOARD_KEYS.map((b) => {
              const n = rank.indexOf(b);
              return (
                <button key={b} className={'ct-opt ct-rank' + (n >= 0 ? ' is-on' : '')} onClick={() => tapBoard(b)} aria-pressed={n >= 0}>
                  <span className="ct-n">{n >= 0 ? n + 1 : ''}</span>{BOARDS[b].name}
                </button>
              );
            })}
          </div>
          {rank.length > 0 && <button className="link" style={{ marginTop: 12 }} onClick={() => setRank([])}>Start over</button>}
        </section>
      )}

      {step === 6 && (
        <section className="ct-body pad">
          <div className="ct-mark">{user.avatar ? <PalArt size={72} happy /> : <Art name="care-calendar" size={64} />}</div>
          <div className="kicker" style={{ textAlign: 'center' }}>Your rhythm</div>
          <h1 className="ct-q" style={{ textAlign: 'center' }}>
            {own ? `A water test every ${own} days.` : `${CARE_USAGE[tier].label} use: a water test ${CARE_USAGE[tier].hint}.`}
          </h1>
          {!own && why.length > 0 && <p className="body" style={{ textAlign: 'center' }}>Because {why.join(' and ')}.</p>}

          <div className="ct-boards">
            <div className="kicker">Test them in this order</div>
            {tiers.map(({ b, tier: t }, i) => (
              <div key={b} className="ct-board">
                <span className="ct-n is-on">{i + 1}</span>
                <div className="grow">
                  <div>{BOARDS[b].name}</div>
                  <div className="small">{own ? (i === 0 ? 'Used the most: check it first' : 'Check it after') : `${CARE_USAGE[t].label} · ${CARE_USAGE[t].hint}`}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="ct-note">
            <p>We always recommend the water test, to be sure each board needs oil.</p>
            <p>If a board looks or feels dry, that’s a sign to oil it right away.</p>
          </div>

          <div className="ct-own">
            {own == null ? (
              <button className="link" onClick={() => setOwn(CARE_USAGE[tier].days || 30)}>Set my own number of days</button>
            ) : (
              <>
                <div className="kicker">Your own number of days</div>
                <div className="ct-stepper">
                  <button aria-label="Fewer days" onClick={() => setOwn(Math.max(7, own - 1))}>−</button>
                  <input type="number" inputMode="numeric" min={7} max={90} value={own} aria-label="Days between water tests"
                    onChange={(e) => { const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) setOwn(Math.min(90, Math.max(1, n))); }}
                    onBlur={() => setOwn(Math.min(90, Math.max(7, own)))} />
                  <button aria-label="More days" onClick={() => setOwn(Math.min(90, own + 1))}>+</button>
                </div>
                <button className="link" onClick={() => setOwn(null)}>Use my test result</button>
              </>
            )}
          </div>

          {nextDate && <p className="small" style={{ textAlign: 'center', marginTop: 18 }}>First water test {nextDate}</p>}
          <Button block onClick={done} style={{ marginTop: 12 }}>{retake ? 'Save my rhythm' : 'Start my plan'}</Button>
        </section>
      )}
    </div>
  );
}
