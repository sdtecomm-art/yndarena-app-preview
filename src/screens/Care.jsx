import { useEffect, useId, useState } from 'react';
import { useNav } from '../nav.jsx';
import { useStore } from '../store.jsx';
import { TopBar, Button, Kicker, Icon, Sheet, DemoNote, Sprig, Chip, Empty, useToast, PhotoSlot, Art, OffTabLink } from '../ui.jsx';
import { PRODUCTS, productsOf, currentProduct } from '../data/products.js';
import { MEDIA } from '../data/media.js';
import { BOARDS } from '../data/recipes.js';
import spineM from '../media/product/yndarena-board-spine-m.webp';
import spineV from '../media/product/yndarena-board-spine-v.webp';
import spineC from '../media/product/yndarena-board-spine-c.webp';
import { LINKS, validAmazonUrl, IS_PREVIEW } from '../data/links.js';
import {
  careStatus, oilPending, fmtDate, fmtShort, daysBetween, iso, fromIso, uid, DAY,
  OCCASION_TYPES, giftInfo, giftWho, whenText, giftChannels, giftChannelText, MONTHS, MONTHS_SHORT, usageOf, usageLine, addUsageInterval, CARE_USAGE, boardDates,
} from '../lib.js';

const MAX_GIFTS = 3;

// Yndarena's existing care video and support address, as used in the care plan emails.
// v20 (2026-12-09): the web page still says the video is in preparation, so the app doesn't link to it yet.
// Put the real video address here when it is published.
export const CARE_VIDEO_URL = null;
export const SUPPORT_EMAIL = 'contact@yndarenahome.com';

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- State of the plan ----------
// Everything here comes from the existing care state (start date, logged checks, oil confirmation).
// Nothing reads the wood: no diagnosis, no score, no streak.
export function careView(care, today) {
  if (care.status !== 'active') {
    return care.status === 'notyet'
      ? { key: 'notyet', kicker: 'When your boards arrive', title: 'Everything is ready for them.', text: 'Tell us the day they come home. Your plan starts that day.', primary: ['My boards are home', 'start'], secondary: null }
      : { key: 'new', kicker: 'First step', title: 'Your boards arrive already oiled.', text: 'Tell us when they’re home. We’ll remind you to do a quick water test, and the water test tells you when they need oil.', primary: ['My boards are home', 'start'], secondary: null };
  }
  const cs = careStatus(care, today);
  const oil = oilPending(care);
  if (oil) {
    return {
      key: 'oil', hot: true, kicker: 'Oil pending',
      title: 'Your boards are asking for oil.',
      text: `The water soaked in on ${fmtDate(fromIso(oil.at))}. Oil them when you can, then let us know.`,
      primary: ['How to oil', 'oil-guide'], secondary: ['I oiled my boards', 'oiled'],
    };
  }
  const last = [...care.checks].sort((a, b) => ((a.oiledAt || a.at) < (b.oiledAt || b.at) ? -1 : 1)).pop();
  const doneToday = last && (last.at === iso(today) || last.oiledAt === iso(today));
  if (doneToday) {
    return {
      key: 'logged', kicker: last.oiledAt === iso(today) ? 'Oiled today' : 'Water test done today',
      title: `Next water test: ${fmtDate(cs.next)}`,
      text: 'We’ll remind you when it’s time.',
      primary: ['Start water test', 'water-test'], secondary: null,
    };
  }
  if (cs.due) {
    return {
      key: 'due', hot: true, kicker: cs.overdueDays > 0 ? `Water test due since ${fmtShort(cs.next)}` : 'Water test due today',
      title: 'Time for a quick water test.',
      text: 'A few drops on a clean, dry board, and a few seconds of watching. You tell us what you saw.',
      primary: ['Start water test', 'water-test'], secondary: null,
    };
  }
  const d = daysBetween(today, cs.next);
  return {
    key: 'upcoming', kicker: 'Next water test',
    title: fmtDate(cs.next, cs.next.getUTCFullYear() !== today.getUTCFullYear()),
    text: `In ${d} day${d === 1 ? '' : 's'}. No oil until a water test says so. We’ll remind you.`,
    primary: ['Start water test', 'water-test'], secondary: null,
  };
}

// Facts the plan already holds, shown as they are.
function planFacts(care, today) {
  if (care.status !== 'active') return [];
  const cs = careStatus(care, today);
  const last = [...care.checks].sort((a, b) => ((a.oiledAt || a.at) < (b.oiledAt || b.at) ? -1 : 1)).pop();
  return [
    ['Tests recorded', `${cs.recorded}`],
    ['Last care', last ? `${last.oiledAt ? 'Oiled' : last.result === 'beads' ? 'Beaded' : 'Soaked in'}, ${fmtShort(fromIso(last.oiledAt || last.at))}` : 'None yet'],
    ['Next water test', fmtShort(cs.next)],
  ];
}

export function useCareActions() {
  const nav = useNav();
  const toast = useToast();
  const { user, updateUser, today } = useStore();
  return (go) => {
    // v24: the plan starts at the end of the care rhythm test.
    if (go === 'start') { nav.switchTab('care', { name: 'care-test', params: { t: Date.now() } }); return; }
    if (go === 'oiled') {
      const p = oilPending(user.care);
      updateUser((u) => { const c = u.care.checks.find((x) => x.at === p.at && x.n === p.n); if (c) { c.oiled = true; c.oiledAt = iso(today); } });
      toast('Oiling saved to your care plan.');
      return;
    }
    if (go.startsWith('focus:')) {
      const focus = go.slice(6);
      if (nav.top?.name === 'care') document.getElementById('care-' + focus)?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
      else nav.switchTab('care', { name: 'care', params: { focus, t: Date.now() } });
      return;
    }
    if (go === 'care') { nav.switchTab('care'); return; }
    nav.push(go);
  };
}

// In Care the water test has its own section right above, so the card doesn't repeat its button there.
export function NextStep({ care, today, compact, hideWaterTest }) {
  const act = useCareActions();
  const v = careView(care, today);
  const facts = compact ? [] : planFacts(care, today);
  return (
    <section className={'next-step' + (v.hot ? ' is-hot' : '')} aria-label="Your next step" data-state={v.key}>
      <div className="next-kicker"><span className="pulse-dot" aria-hidden="true" />{v.kicker}</div>
      <h2 className="next-title">{v.title}</h2>
      <p className="next-text">{v.text}</p>
      {!(hideWaterTest && v.primary[1] === 'water-test') && <div className="next-actions">
        <Button block onClick={() => act(v.primary[1])}>{v.primary[0]}</Button>
        {v.secondary && <Button block variant="text" onClick={() => act(v.secondary[1])}>{v.secondary[0]}</Button>}
      </div>}
      {facts.length > 0 && (
        <dl className="plan-facts">
          {facts.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}
        </dl>
      )}
    </section>
  );
}

// Yndarena's three boards, from the product reference in the brand kit.
export function ProductStrip({ className = '' }) {
  const m = MEDIA['product-boards-spines'];
  return (
    <figure className={'product-strip ' + className}>
      <img src={m.src} srcSet={m.srcSet} sizes="(max-width: 500px) 92vw, 360px" alt={m.alt} width={m.width} height={m.height} decoding="async" />
    </figure>
  );
}

// ---------- Illustrations ----------
// Drawn, labelled as illustrations: they explain what to look for, they never stand for the customer's board.
// Modelled on the owner's reference of water held on a wooden surface: clear water in irregular, slightly lobed
// drops and small pools, the grain visible through them, a fine edge and small reflections. Absorbed water uses
// the same wood, light, places and amount: no volume, no edge, no reflections, only a diffuse darker patch.

// Organic outline: a closed smooth curve around (cx, cy), stretched by sx and turned by rot (degrees).
function blobPath({ cx, cy, r, sx = 1, rot = 0, seed = 1 }, grow = 1) {
  const n = 24, pts = [];
  const a = 0.08 + (seed % 3) * 0.035, b = 0.06 + (seed % 2) * 0.05, c = 0.035;
  const p1 = seed * 1.7, p2 = seed * 2.3, p3 = seed * 0.9;
  const t = (rot * Math.PI) / 180, ct = Math.cos(t), st = Math.sin(t);
  for (let k = 0; k < n; k++) {
    const th = (2 * Math.PI * k) / n;
    const rr = r * grow * (1 + a * Math.sin(2 * th + p1) + b * Math.sin(3 * th + p2) + c * Math.sin(5 * th + p3));
    const x = rr * Math.cos(th) * sx, y = rr * Math.sin(th);
    pts.push([cx + x * ct - y * st, cy + x * st + y * ct]);
  }
  // Catmull-Rom through the points, as cubic Béziers.
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], q1 = pts[i], q2 = pts[(i + 1) % n], p3_ = pts[(i + 2) % n];
    const c1 = [q1[0] + (q2[0] - p0[0]) / 6, q1[1] + (q2[1] - p0[1]) / 6], c2 = [q2[0] - (p3_[0] - q1[0]) / 6, q2[1] - (p3_[1] - q1[1]) / 6];
    d += ` C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${q2[0].toFixed(2)} ${q2[1].toFixed(2)}`;
  }
  return d + 'Z';
}

// The same water in both states: sizes vary, some drops have run together into small pools.
const WATER = [
  { cx: 48, cy: 40, r: 15, sx: 1.7, rot: -8, seed: 1 },
  { cx: 110, cy: 33, r: 8, sx: 1.2, rot: 15, seed: 2 },
  { cx: 121, cy: 73, r: 11, sx: 1.45, rot: 24, seed: 3 },
  { cx: 70, cy: 80, r: 9, sx: 1.35, rot: -18, seed: 4 },
  { cx: 29, cy: 86, r: 5, sx: 1.1, seed: 5 },
  { cx: 95, cy: 57, r: 4.6, sx: 1.05, seed: 6 },
  { cx: 142, cy: 27, r: 3.8, sx: 1.2, seed: 7 },
  { cx: 140, cy: 96, r: 3.2, seed: 8 },
];

export function Wood({ id, w = 160, h = 110 }) {
  const lines = Math.round(h / 4.2);
  return (
    <>
      <defs>
        <linearGradient id={id + 'wood'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b47a4e" /><stop offset=".55" stopColor="#a06a42" /><stop offset="1" stopColor="#8a5733" /></linearGradient>
      </defs>
      <rect width={w} height={h} fill={`url(#${id}wood)`} />
      {Array.from({ length: lines }, (_, i) => {
        const y = (i + 0.5) * (h / lines), wob = 1.6 + (i % 4) * 0.7;
        return <path key={i} d={`M-6 ${y.toFixed(1)} C ${w * 0.3} ${(y - wob).toFixed(1)}, ${w * 0.62} ${(y + wob * 1.3).toFixed(1)}, ${w + 6} ${(y - wob * 0.4).toFixed(1)}`} stroke={i % 5 === 2 ? '#d29a6a' : '#5d3820'} strokeWidth={i % 3 ? 0.45 : 0.9} fill="none" opacity={i % 5 === 2 ? 0.28 : 0.3 + (i % 3) * 0.06} />;
      })}
    </>
  );
}

// One body of water sitting on the wood: clear, the grain shows through, a fine edge and small reflections.
export function SurfaceWater({ b, id }) {
  const d = blobPath(b);
  // Reflections sit inside the water, on its upper-left side, following the shape's own turn.
  const t = ((b.rot || 0) * Math.PI) / 180, sx = b.sx || 1;
  const at = (u, v) => [b.cx + u * Math.cos(t) - v * Math.sin(t), b.cy + u * Math.sin(t) + v * Math.cos(t)];
  const [hx, hy] = at(-b.r * sx * 0.34, -b.r * 0.36), hr = Math.max(0.7, b.r * 0.12);
  const [gx, gy] = at(b.r * sx * 0.38, b.r * 0.28);
  // The dark line under the edge is only a crescent outside the water, so the wood inside keeps its own tone.
  const mid = `${id}m${b.seed}${Math.round(b.cx)}${Math.round(b.cy)}`;
  return (
    <g>
      <mask id={mid} maskUnits="userSpaceOnUse">
        <path d={d} transform="translate(.7 1.1)" fill="#fff" />
        <path d={d} fill="#000" />
      </mask>
      <path d={d} transform="translate(.7 1.1)" fill="#3a1d0b" opacity=".55" mask={`url(#${mid})`} />
      <path d={d} fill={`url(#${id}water)`} />
      <path d={d} fill="none" stroke="#4a2810" strokeOpacity=".4" strokeWidth=".45" />
      <path d={blobPath(b, 0.78)} transform="translate(.6 .9)" fill="none" stroke="#ffe3c4" strokeOpacity=".1" strokeWidth={Math.max(0.6, b.r * 0.1)} />
      <ellipse cx={hx} cy={hy} rx={hr * 1.6} ry={hr * 0.7} transform={`rotate(-30 ${hx} ${hy})`} fill="#fff" opacity=".7" />
      {b.r > 7 && <circle cx={gx} cy={gy} r={hr * 0.45} fill="#fff" opacity=".45" />}
    </g>
  );
}

export function WaterDefs({ id }) {
  return (
    <defs>
      <linearGradient id={id + 'water'} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff4e6" stopOpacity=".24" />
        <stop offset=".55" stopColor="#ffd9b0" stopOpacity=".1" />
        <stop offset="1" stopColor="#ffd9b0" stopOpacity=".04" />
      </linearGradient>
      <filter id={id + 'soak'} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4" /></filter>
    </defs>
  );
}

export const DROPS_SHOT = {
  beads: 'Water beading on an oiled Yndarena board. Macro, soft side light.',
  soaks: 'The same spot on a dry board: the water soaking in, darker patches.',
  drops: 'A hand placing a few drops of water on a clean board.',
};
export function DropsArt({ kind, className = '' }) {
  return <PhotoSlot shot={DROPS_SHOT[kind]} ratio="4 / 3" className={'drops-photo ' + className} small={className.includes('small')} />;
}

// Seconds to watch the drops. Editorial guidance, to be confirmed on Yndarena's real boards.
const WATCH_SECONDS = 5;

const RESULTS = {
  beads: { title: 'It beads up', look: 'The water stays on the surface in drops or small pools.', means: 'The grain is still holding its oil.', todo: 'No oil needed today.', short: 'No oil needed.' },
  soaks: { title: 'It soaks in', look: 'The water sinks into the wood, leaving a darker patch.', means: 'The wood is asking for oil.', todo: 'Oil it when you can.', short: 'Time to oil.' },
};

// The water test is the heart of the care plan (owner, 2026-11-10): on the Home it gets its own feature, with the
// two outcomes side by side, the plan's own dates and one clear button.
export function WaterTestFeature({ care, today }) {
  const nav = useNav();
  const active = care.status === 'active';
  const cs = active ? careStatus(care, today) : null;
  const status = !active ? null : cs.due ? (cs.overdueDays > 0 ? `Due since ${fmtShort(cs.next)}` : 'Due today') : `Next ${fmtShort(cs.next)}`;
  return (
    <section className={'wt-feature' + (cs?.due ? ' is-due' : '')} aria-label="Water test">
      <div className="wt-f-head">
        <h2 className="wt-f-title">Water test</h2>
        {status && <span className="wt-f-status"><span className="pulse-dot" aria-hidden="true" />{status}</span>}
      </div>
      <div className="wt-f-art">
        {['beads', 'soaks'].map((k) => (
          <div key={k} className="wt-f-col">
            <DropsArt kind={k} />
            <span className="wt-f-res">{k === 'beads' ? 'Beads up: no oil' : 'Soaks in: oil it'}</span>
          </div>
        ))}
      </div>
      <Button block onClick={() => (active ? nav.push('water-test') : nav.push('water-test', { practice: true }))}>{active ? 'Start water test' : 'Try it'}</Button>
    </section>
  );
}

function ResultCompare() {
  return (
    <div className="compare">
      {['beads', 'soaks'].map((k) => (
        <div key={k} className="compare-col">
          <DropsArt kind={k} />
          <div className="compare-title">{RESULTS[k].title}</div>
          <div className={'compare-todo' + (k === 'soaks' ? ' is-oil' : '')}>{RESULTS[k].todo}</div>
        </div>
      ))}
    </div>
  );
}

// ---------- Oil and care content ----------
// Materials, timing and the reminders schedule are approved facts (set contents, care plan emails, schedule).
// Step wording is a draft pending Yndarena's approval: see the review panel. Everyday care was removed (owner,
// 2026-11-08): the care video covers it.
export const OIL_FACTS = [
  ['What you need', 'The mineral oil that came with your set, a clean lint-free cloth, and a clean, dry board.'],
  ['When', 'Only when the water test soaks in. Your boards arrive already oiled.'],
  ['Where', 'Every surface: both faces and all four edges.'],
];

export const OIL_STEPS = [
  { title: 'Start clean and dry', text: 'Wash, wipe and let it dry completely.', art: 'dry' },
  { title: 'Oil on the surface', text: 'Enough to cover one face once spread.', art: 'pour' },
  { title: 'Spread it with a cloth', text: 'Along the grain. Then the other face and the edges.', art: 'spread' },
  { title: 'Let the wood drink it in', text: 'Stand it on its edge while the oil soaks in.', art: 'rest' },
  { title: 'Wipe off what is left', text: 'With a clean, dry part of the cloth.', art: 'wipe' },
];

const STEP_SHOT = {
  dry: 'A clean board drying on its edge against the wall.',
  pour: 'Mineral oil pouring onto the face of the board.',
  spread: 'A hand spreading the oil with a cloth, along the grain.',
  rest: 'The oiled board standing on its edge while the oil soaks in.',
  wipe: 'A dry cloth wiping off the excess oil.',
};
function StepArt({ kind }) {
  return <PhotoSlot shot={STEP_SHOT[kind]} ratio="3 / 2" className="step-photo" />;
}



function OilSheet({ open, onClose }) {
  return (
    <Sheet open={open} onClose={onClose} title="I need board oil">
      <p className="body" style={{ marginTop: 0 }}>Your set came with mineral oil. When the oil runs out, any food-safe mineral oil made for cutting boards will do.</p>
      <div className="kit-card">
        <div className="label">Yndarena board oil</div>
        <p className="small" style={{ margin: '6px 0 12px' }}>On its way. It will be available in the Yndarena store.</p>
        <Button block disabled>Store link coming soon</Button>
      </div>
      <div style={{ marginTop: 12 }}><DemoNote>Store link pending. No purchases happen in this preview.</DemoNote></div>
    </Sheet>
  );
}

// ---------- Care tab ----------
export default function Care({ params = {}, root }) {
  const seg = params.seg || 'care';
  if (seg === 'gifts') {
    return (
      <>
        <TopBar title="Gift dates" />
        <GiftDates startAdd={params.add} />
      </>
    );
  }
  return <CarePlan params={params} root={root} />;
}

function Section({ id, n, title, lead, children, first }) {
  return (
    <section className={'care-sec' + (first ? ' is-first' : '')} id={'care-' + id} aria-labelledby={'care-h-' + id}>
      <div className="care-sec-head">
        {n && <span className="care-sec-n">{n}</span>}
        <h2 className="h2" id={'care-h-' + id}>{title}</h2>
      </div>
      {lead && <p className="care-lead">{lead}</p>}
      {children}
    </section>
  );
}


// v25.1 (owner, 2026-12-10): the test result is always in sight on Care, one card per board with its own next
// water test, in the order to test them, so nobody has to remember which board is next. The water test decides.
const SPINE = { m: spineM, v: spineV, c: spineC };
export function boardSchedule(care, today) {
  const custom = usageOf(care) === 'custom';
  return boardDates(care)?.map(({ b, i, tier, next }) => ({
    b, i, next, info: custom ? { label: 'Your own', hint: `every ${care.customDays} days` } : CARE_USAGE[tier],
    days: next ? daysBetween(today, next) : null, due: !!next && next <= today,
  })) || null;
}
function BoardSchedule({ care, today }) {
  const nav = useNav();
  const rows = boardSchedule(care, today);
  const retake = () => nav.push('care-test', { retake: true, t: Date.now() });
  if (!rows) {
    return (
      <section className="pad bs" aria-labelledby="bs-h">
        <div className="bs-empty">
          <Art name="care-calendar" size={56} />
          <h2 id="bs-h" className="bs-title">When to oil each board</h2>
          <p className="small" style={{ margin: '4px 0 12px' }}>Five quick questions give each board its own water test date.</p>
          <Button block onClick={() => nav.switchTab('care', { name: 'care-test', params: { t: Date.now() } })}>Take the board care test</Button>
        </div>
      </section>
    );
  }
  const active = care.status === 'active';
  return (
    <section className="pad bs" aria-labelledby="bs-h">
      <div className="row-between">
        <h2 id="bs-h" className="bs-title">Your boards’ water tests</h2>
        <button className="link" onClick={retake}>Retake test</button>
      </div>
      <p className="small bs-sub">From your test on {fmtShort(fromIso(care.test.at))}. Test them in this order, each on its own date.</p>
      <ol className="bs-list">
        {rows.map((r) => (
          <li key={r.b} className={'bs-board' + (r.due ? ' is-due' : '')} style={{ '--i': r.i }}>
            <span className="bs-n">{r.i + 1}</span>
            <img className="bs-spine" src={SPINE[r.b]} alt="" />
            <div className="grow">
              <div className="bs-name">{BOARDS[r.b].name}</div>
              <div className="small">{r.info.label} use · {r.info.hint}</div>
            </div>
            <div className="bs-when">
              {!active || !r.next ? <span className="small">Starts when they’re home</span>
                : r.due ? <><span className="bs-date">Today</span><span className="bs-in">Water test due</span></>
                : <><span className="bs-date">{fmtShort(r.next)}</span><span className="bs-in">in {r.days} day{r.days === 1 ? '' : 's'}</span></>}
            </div>
          </li>
        ))}
      </ol>
      <div className="bs-note" role="note">
        <span className="bs-drop" aria-hidden="true"><Icon name="drop" size={22} /></span>
        <p><strong>Always do the water test first.</strong> A few drops tell you for sure if a board needs oil. And if a board looks or feels dry, oil it right away, whatever the date.</p>
      </div>
    </section>
  );
}

// After a water test: the current reminder setting, and a quick way to change it. Changing it never edits a result.
function ReminderQuick() {
  const nav = useNav();
  const { user } = useStore();
  return (
    <div className="rq">
      <div className="rq-row">
        <div className="grow">
          <div className="rq-k">Water test reminders</div>
          <div className="rq-v">{usageLine(user.care)}</div>
        </div>
        <button className="link" onClick={() => nav.push('care-test', { retake: true, t: Date.now() })}>Retake test</button>
      </div>
    </div>
  );
}

// How often we remind: part of the plan itself, next to the next check and the channels. No FAQ.
function ReminderPlan({ care, today }) {
  const nav = useNav();
  const { updateUser } = useStore();
  const active = care.status === 'active';
  const cs = active ? careStatus(care, today) : null;
  const on = care.prefs.email || care.prefs.app;
  return (
    <section className="reminder-plan" aria-labelledby="remind-h">
      <h2 id="remind-h" className="rp-title">Reminders</h2>
      <div className="rp-next">
        <Icon name="bell" size={16} />
        <span>{!active ? 'Starts when your boards are home' : !on ? 'Reminders off' : cs.due ? 'Water test due now' : `Next water test ${fmtShort(cs.next)}`}</span>
      </div>
      <div className="rp-channels">
        {[['email', 'By email'], ['app', 'In the app']].map(([k, t]) => (
          <button key={k} className="list-row" onClick={() => updateUser((u) => { u.care.prefs[k] = !u.care.prefs[k]; })} role="switch" aria-checked={care.prefs[k]}>
            <div className="grow"><div>{t}</div></div>
            <span className={'switch' + (care.prefs[k] ? ' is-on' : '')} />
          </button>
        ))}
      </div>
      <DemoNote>Simulated in this preview. No emails or notifications are sent.</DemoNote>
    </section>
  );
}

// v21: which Yndarena product this care is for. One category today; the picker is ready for the next ones.
function ProductPicker() {
  const { user, updateUser } = useStore();
  const toast = useToast();
  const mine = productsOf(user);
  const cur = currentProduct(user);
  return (
    <section className="pad prod-pick" aria-label="Your Yndarena products">
      <div className="prod-chips" role="radiogroup" aria-label="Product">
        {mine.map((k) => (
          <button key={k} role="radio" aria-checked={cur === k} className={'prod-chip' + (cur === k ? ' is-on' : '')} onClick={() => updateUser((u) => { u.careProduct = k; })}>
            <span className="prod-ico" aria-hidden="true"><Art name="board-oiling" size={26} /></span>
            <span className="grow"><span className="prod-t">{PRODUCTS[k].name}</span><span className="prod-s">{PRODUCTS[k].set}</span></span>
          </button>
        ))}
        <button className="prod-chip is-add" onClick={() => toast('More Yndarena products are on the way. Each one will have its own care here.')}>
          <Icon name="plus" size={18} /><span>Add a product</span>
        </button>
      </div>
    </section>
  );
}

// The guides for the chosen product. Cleaning is a short video on Yndarena's social accounts, opened outside the app.
function CareGuides() {
  const { user } = useStore();
  const act = useCareActions();
  const toast = useToast();
  const p = PRODUCTS[currentProduct(user)];
  const clean = () => (p.cleanVideo ? window.open(p.cleanVideo, '_blank', 'noopener') : toast('The cleaning video is coming soon.'));
  return (
    <div className="guide-rail is-grid" role="list" aria-label="Care guides" style={{ marginTop: 18 }}>
      <button role="listitem" className="guide-tile" onClick={() => act('oil-guide')}>
        <span className="ico is-3d"><Art name="board-oiling" size={40} /></span><span className="t">How to oil</span>
      </button>
      <button role="listitem" className="guide-tile" onClick={clean}>
        <span className="ico"><Icon name="wash" size={26} /></span><span className="t">How to clean</span><span className="guide-src">Video</span>
      </button>
    </div>
  );
}

function CarePlan({ params, root }) {
  const nav = useNav();
  const { user, updateUser, today } = useStore();
  const care = user.care;

  useEffect(() => {
    if (!params.focus) return;
    const t = setTimeout(() => document.getElementById('care-' + params.focus)?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' }), 60);
    return () => clearTimeout(t);
  }, [params.focus, params.t]);

  const active = care.status === 'active';
  const cs = active ? careStatus(care, today) : null;
  const history = [...care.checks].sort((a, b) => (a.at < b.at ? 1 : -1));

  return (
    <div className="care-screen">
      {root ? (
        <>
          <header className="care-head pad">
            <h1 className="display-l">Care</h1>
          </header>
          <ProductPicker />
          <BoardSchedule care={care} today={today} />
          <div className="pad stack-12">
            {careView(care, today).primary[1] !== 'water-test' && <NextStep care={care} today={today} compact />}
            <WaterTestFeature care={care} today={today} />
          </div>
          <CareGuides />
          {/* v22.2: reminders and history one tap deeper, so the tab shows only what to do next. */}
          <div className="pad" style={{ marginTop: 22 }}>
            <button className="reminder-card tap home-row" onClick={() => nav.push('care', { t: Date.now() })}>
              <div className="round-ico is-3d"><Art name="care-calendar" size={34} /></div>
              <div>
                <div style={{ fontSize: 16, lineHeight: 1.3 }}>Reminders</div>
                <div className="small">Email and in-app alerts, past water tests</div>
              </div>
              <Icon name="chevron" size={18} />
            </button>
          </div>
        </>
      ) : <TopBar title="Reminders" />}

      {!root && <div className="pad">
        <ReminderPlan care={care} today={today} />
      </div>}

      {!root && <section className="care-sec" id="care-history">
        <details className="history" open={params.focus === 'history' || undefined}>
          <summary>
            <span className="label">History</span>
            <Icon name="chevron" size={18} className="chev" />
          </summary>
          {active && (
            <div className="timeline" style={{ marginTop: 12 }}>
              <div className="tl-item is-now">
                <div className="row-between"><span style={{ fontSize: 16 }}>Next water test</span><span className="small">{fmtDate(cs.next, cs.next.getUTCFullYear() !== today.getUTCFullYear())}</span></div>
                <div className="small">{cs.due ? 'Due now' : usageLine(care)}</div>
              </div>
              {history.map((c, i) => (
                <div key={c.at + i} className="tl-item is-done">
                  <div className="row-between"><span style={{ fontSize: 16 }}>Water test</span><span className="small">{fmtDate(fromIso(c.at), fromIso(c.at).getUTCFullYear() !== today.getUTCFullYear())}</span></div>
                  <div className="small">{c.result === 'beads' ? 'Water stayed on the surface. No oil needed.' : c.oiled ? `Water soaked in. Oiled${c.oiledAt ? ` ${fmtShort(fromIso(c.oiledAt))}` : ''}.` : 'Water soaked in. Oil pending.'}</div>
                </div>
              ))}
              <div className="tl-item is-done">
                <div className="row-between"><span style={{ fontSize: 16 }}>Boards came home</span><span className="small">{fmtDate(fromIso(care.startedAt), fromIso(care.startedAt).getUTCFullYear() !== today.getUTCFullYear())}</span></div>
              </div>
            </div>
          )}
          {care.status === 'none' && <Button block variant="text" onClick={() => updateUser((u) => { u.care.status = 'notyet'; })}>My boards haven’t arrived yet</Button>}
        </details>
      </section>}

    </div>
  );
}

// ---------- Oil guide ----------
export function OilGuide() {
  const nav = useNav();
  const toast = useToast();
  const { user, updateUser, today } = useStore();
  const [kit, setKit] = useState(false);
  const pending = oilPending(user.care);
  const markOiled = () => {
    updateUser((u) => { const c = u.care.checks.find((x) => x.at === pending.at && x.n === pending.n); if (c) { c.oiled = true; c.oiledAt = iso(today); } });
    nav.pop();
    toast('Oiling saved to your care plan.');
  };
  return (
    <>
      <TopBar close title="How to oil" />
      <div className="pad oil-guide">
        <h1 className="display-m">Oil your boards.</h1>
        <p className="lead" style={{ margin: '8px 0 0' }}>The oil from your set and a clean cloth. Both faces and all edges.</p>
        <ol className="oil-steps">
          {OIL_STEPS.map((s, i) => (
            <li key={s.title}>
              <StepArt kind={s.art} />
              <div>
                <div className="step-t"><span className="step-n">{i + 1}</span>{s.title}</div>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        {CARE_VIDEO_URL && (
          <a className="video-link" href={CARE_VIDEO_URL} target="_blank" rel="noreferrer">
            <span className="play"><Icon name="play" size={14} fill="currentColor" /></span>
            <span className="grow"><span className="t">Watch the care video</span></span>
            <Icon name="external" size={16} />
          </a>
        )}
        <div className="stack-8" style={{ marginTop: 20 }}>
          {pending ? (
            <>
              <Button block onClick={markOiled}>I oiled my boards</Button>
              <Button block variant="text" onClick={() => { nav.pop(); toast('Saved. Oil them when you can.'); }}>I’ll do it later</Button>
            </>
          ) : (
            <Button block onClick={() => nav.pop()}>Done</Button>
          )}
          <Button block variant="ghost" icon="bag" onClick={() => setKit(true)}>I need board oil</Button>
        </div>
      </div>
      <OilSheet open={kit} onClose={() => setKit(false)} />
    </>
  );
}

// ---------- Water test ----------
// The customer does the test on the real board; the screen only guides, times and records what they saw.
// practice: a walkthrough that never saves a result.
export function WaterTest({ params = {} }) {
  const nav = useNav();
  const toast = useToast();
  const { user, updateUser, today } = useStore();
  const practice = !!params.practice;
  const [step, setStep] = useState('drops');
  // A small helper count, started only once the drops are on the board. It never decides anything.
  const [secs, setSecs] = useState(WATCH_SECONDS);
  const [kit, setKit] = useState(false);
  const cs = careStatus(user.care, today);
  const active = user.care.status === 'active';

  useEffect(() => {
    if (step !== 'watch' || secs <= 0) return;
    const t = setTimeout(() => setSecs(secs - 1), 1000);
    return () => clearTimeout(t);
  }, [step, secs]);

  const log = (res) => {
    if (practice || !active) return;
    // v25.1: the test counts for the boards that were due (all of them when none was), so each keeps its own date.
    const sched = boardSchedule(user.care, today);
    const dueB = sched?.filter((r) => r.due).map((r) => r.b);
    updateUser((u) => { u.care.checks.push({ n: u.care.checks.length + 1, at: iso(today), result: res, oiled: false, due: cs.due, ...(dueB?.length ? { boards: dueB } : {}) }); });
  };
  const choose = (res) => { log(res); setStep(res); };
  // After a check, the next one counts from today.
  const nextDate = active ? fmtDate(addUsageInterval(today, usageOf(user.care), user.care)) : null;


  const order = ['drops', 'watch', 'result'];
  const idx = Math.min(order.indexOf(step) < 0 ? 3 : order.indexOf(step), 3);

  return (
    <>
      <TopBar close title={practice ? 'Water test · walkthrough' : 'Water test'} />
      <div className="pad wt">
        <div className="wt-progress" aria-label={`Step ${Math.min(idx + 1, 3)} of 3`}>
          {['Drops', 'Wait', 'Result'].map((t, i) => <span key={t} className={idx >= i ? 'on' : ''}>{t}</span>)}
        </div>
        {practice && <div className="wt-practice">Walkthrough: nothing is saved to your care plan.</div>}

        {step === 'drops' && (
          <>
            <DropsArt kind="drops" />
            <h1 className="display-m" style={{ marginTop: 16 }}>Put a few drops of water on the board.</h1>
            <Button block style={{ marginTop: 22 }} onClick={() => { setStep('watch'); setSecs(WATCH_SECONDS); }}>Done</Button>
          </>
        )}

        {step === 'watch' && (
          <>
            <h1 className="display-m">Wait about 5 seconds.</h1>
            <div className="watch-count" role="timer" aria-live="off" aria-label={secs > 0 ? `About ${secs} seconds` : 'Ready'}>
              <Icon name="clock" size={15} />
              <span>{secs > 0 ? `${secs} s` : 'Ready'}</span>
            </div>
            <Button block style={{ marginTop: 22 }} onClick={() => setStep('result')}>Next</Button>
          </>
        )}

        {step === 'result' && (
          <>
            <h1 className="display-m">What did the water do?</h1>
            <div className="stack-12" style={{ marginTop: 16 }}>
              {['beads', 'soaks'].map((k) => (
                <button key={k} className="result-card" onClick={() => choose(k)}>
                  <DropsArt kind={k} label={false} />
                  <span className="rc-body">
                    <span className="rc-title">{RESULTS[k].title}</span>
                    <span className="rc-look">{RESULTS[k].short}</span>
                  </span>
                </button>
              ))}
            </div>
            <Button block variant="ghost" style={{ marginTop: 12 }} onClick={() => setStep('unsure')}>I’m not sure</Button>
          </>
        )}

        {step === 'unsure' && (
          <>
            <h1 className="display-m">No need to guess.</h1>
            <p className="body" style={{ margin: '8px 0 16px' }}>Compare with the two photos, or try a fresh spot in good light.</p>
            <ResultCompare />
            <div className="stack-8" style={{ marginTop: 18 }}>
              <Button block onClick={() => setStep('result')}>I can tell now</Button>
              <Button block variant="ghost" onClick={() => setStep('drops')}>Try a fresh spot</Button>
              <Button block variant="text" onClick={() => { nav.pop(); toast('Nothing saved. Try again whenever you like.'); }}>Leave without saving</Button>
            </div>
          </>
        )}

        {step === 'beads' && (
          <div className="wt-done">
            <DropsArt kind="beads" label={false} className="small" />
            <h1 className="display-m" style={{ marginTop: 18 }}>You’re all set.</h1>
            <p className="lead" style={{ margin: '8px 0 0' }}>No oil needed. Wipe the board dry.</p>
            {!practice && nextDate && <p className="small" style={{ marginTop: 6 }}>Next test {nextDate}.</p>}
            <Button block style={{ marginTop: 22 }} onClick={() => { nav.pop(); if (!practice && active) toast('Water test saved to your care plan.'); }}>Done</Button>
            {!practice && active && <ReminderQuick />}
          </div>
        )}

        {step === 'soaks' && (
          <>
            <DropsArt kind="soaks" label={false} className="small" />
            <h1 className="display-m" style={{ marginTop: 18 }}>The wood is asking for oil.</h1>
            <p className="body" style={{ margin: '8px 0 6px' }}>Let it dry, then oil it in the next few days.</p>
            <div className="oil-choice" style={{ marginTop: 16 }}>
              <button className="choice" onClick={() => nav.replace('oil-guide')}><Icon name="check" size={18} /><span>I already have board oil</span></button>
              <button className="choice" onClick={() => setKit(true)}><Icon name="bag" size={18} /><span>I need board oil</span></button>
            </div>
            <Button block variant="text" style={{ marginTop: 10 }} onClick={() => { nav.pop(); if (!practice && active) toast('We’ll keep “Oil pending” on your Home until you oil them.'); }}>I’ll oil them later</Button>
            {!practice && active && <ReminderQuick />}
            <OilSheet open={kit} onClose={() => setKit(false)} />
          </>
        )}
        <div style={{ marginTop: 22 }}><DemoNote>{practice ? 'Walkthrough with demo data. Nothing is saved.' : active ? 'Guided test with demo data. Results are saved only in this preview.' : 'Your plan starts when your boards are home, so this test is not saved.'}</DemoNote></div>
      </div>
    </>
  );
}

// ---------- Gift dates ----------
export function GiftDates({ startAdd }) {
  const { user, updateUser, today } = useStore();
  const nav = useNav();
  // New dates start with both channels; each Home can keep one or both.
  const blank = () => ({ id: null, name: '', occasion: 'Birthday', m: today.getUTCMonth() + 1, d: today.getUTCDate(), once: false, y: today.getUTCFullYear(), push: true, email: true });
  const [edit, setEdit] = useState(() => (startAdd && user.gifts.length < MAX_GIFTS ? blank() : null));
  const [plan, setPlan] = useState(null);
  const gifts = user.gifts.map((g) => ({ g, ...giftInfo(g, today) })).sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999));

  return (
    <div className="pad" style={{ marginTop: 8 }}>
      {gifts.length === 0 && (
        <div style={{ marginTop: 14 }}>
          <Empty title="Keep a special date close" action={<Button small onClick={() => setEdit(blank())}>Add a date</Button>} />
        </div>
      )}
      <div style={{ marginTop: 8 }}>
        {gifts.map(({ g, date, days, stage, first, second, sentOn }) => (
          <div key={g.id} style={{ borderBottom: '1px solid var(--c-line)' }}>
            <button className="gift-card" style={{ borderBottom: 0 }} onClick={() => { const [m, d] = g.md.split('-').map(Number); setEdit({ id: g.id, name: g.name, occasion: g.occasion, m, d, once: !!g.y, y: g.y || today.getUTCFullYear(), ...giftChannels(g) }); }}>
              <div className="date-badge">
                <span className="m">{date ? MONTHS_SHORT[date.getUTCMonth()] : '—'}</span>
                <span className="d">{date ? date.getUTCDate() : ''}</span>
              </div>
              <div>
                <div style={{ fontSize: 16.5, lineHeight: 1.3 }}>{giftWho(g)}</div>
                <div className="small">{date ? (days === 0 ? 'Today' : `In ${days} days`) : 'Date has passed'}</div>
              </div>
              <Icon name="edit" size={18} />
            </button>
            {date && (
              <div className="row wrap" style={{ gap: 6, padding: '0 0 14px 68px' }}>
                <button className="link" onClick={() => setPlan(g)}>Plan a gift</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {gifts.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <Button block variant="ghost" icon="plus" disabled={gifts.length >= MAX_GIFTS} aria-describedby={gifts.length >= MAX_GIFTS ? 'gift-max' : undefined} onClick={() => setEdit(blank())}>Add a date</Button>
          {gifts.length >= MAX_GIFTS && <p className="small muted" id="gift-max" style={{ margin: '8px 0 0', textAlign: 'center' }}>You can keep up to {MAX_GIFTS} dates. Remove one to add another.</p>}
        </div>
      )}

      <GiftEditor value={edit} onClose={() => setEdit(null)} today={today} onSave={(v) => {
        updateUser((u) => {
          const md = `${String(v.m).padStart(2, '0')}-${String(v.d).padStart(2, '0')}`;
          const prev = u.gifts.find((x) => x.id === v.id);
          // Channels belong to this date only (never the care plan). Editing keeps addedAt, so reminders already
          // sent for this date are not sent again; each stage goes once to each chosen channel.
          const g = { ...(prev || {}), id: v.id || uid('g'), name: v.name.trim().slice(0, 60), occasion: v.occasion, md, channels: { push: !!v.push, email: !!v.email } };
          // Only a new date records when it was added. An edit never does, so it cannot trigger a reminder again.
          if (!prev) g.addedAt = iso(today);
          if (v.once) g.y = v.y; else delete g.y;
          const i = u.gifts.findIndex((x) => x.id === v.id);
          if (i >= 0) u.gifts[i] = g; else u.gifts.push(g);
        });
        setEdit(null);
      }} onDelete={(id) => { updateUser((u) => { u.gifts = u.gifts.filter((x) => x.id !== id); }); setEdit(null); }} />

      <Sheet open={!!plan} onClose={() => setPlan(null)} title="Plan a gift">
        {plan && <PlanGift g={plan} />}
      </Sheet>
    </div>
  );
}

// Plan a gift: one useful option, Yndarena on Amazon. Opening Amazon never marks a gift as bought.
function PlanGift({ g }) {
  const url = LINKS.amazonStore;
  const ready = validAmazonUrl(url);
  return (
    <>
      <PhotoSlot shot="The Yndarena box, gift-wrapped, on a kitchen counter." ratio="16 / 10" />
      <p className="body" style={{ marginTop: 14 }}>Find a thoughtful gift for {g.name}’s home.</p>
      <div className="gift-option is-primary">
        <div className="go-head">
          <span className="round-ico is-3d"><Art name="gifts" size={34} /></span>
          <div><div className="go-t">Give Yndarena</div><div className="go-s">A thoughtful gift for their home.</div></div>
        </div>
        {ready ? (
          <a className="btn btn-primary btn-block" href={url} target="_blank" rel="noopener noreferrer" aria-label="View on Amazon, opens Amazon"><span>View on Amazon</span></a>
        ) : (
          <button className="btn btn-primary btn-block" disabled aria-describedby="amazon-pending"><span>View on Amazon</span></button>
        )}
        {!ready && IS_PREVIEW && <p className="go-note" id="amazon-pending">Amazon link pending in this preview.</p>}
      </div>
    </>
  );
}

function GiftEditor({ value, onClose, onSave, onDelete, today }) {
  const [v, setV] = useState(value);
  useEffect(() => { setV(value); }, [value]);
  if (!v) return <Sheet open={false} onClose={onClose} />;
  const daysIn = new Date(Date.UTC(v.once ? v.y : 2024, v.m, 0)).getUTCDate();
  const thisYear = today.getUTCFullYear();
  const target = v.once ? new Date(Date.UTC(v.y, v.m - 1, v.d)) : null;
  const past = target && target < new Date(today.getTime() - DAY);
  const anyChannel = v.push || v.email;
  const valid = v.name.trim() && v.d <= daysIn && !past && anyChannel;
  return (
    <Sheet open={!!value} onClose={onClose} title={v.id ? 'Edit date' : 'Add a date'} tall>
      <div className="stack-16">
        <label className="field">
          <span className="label">First name</span>
          <input className="input" value={v.name} maxLength={60} placeholder="Ana" onChange={(e) => setV({ ...v, name: e.target.value })} />
        </label>
        <div>
          <span className="label">Occasion</span>
          <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
            {OCCASION_TYPES.map((o) => <Chip key={o} active={v.occasion === o} onClick={() => setV({ ...v, occasion: o })}>{o}</Chip>)}
          </div>
        </div>
        <div className="row" style={{ gap: 14 }}>
          <label className="field grow">
            <span className="label">Month</span>
            <select className="input" value={v.m} onChange={(e) => setV({ ...v, m: +e.target.value })}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </label>
          <label className="field" style={{ width: 90 }}>
            <span className="label">Day</span>
            <select className="input" value={v.d} onChange={(e) => setV({ ...v, d: +e.target.value })}>
              {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={v.once} onChange={(e) => setV({ ...v, once: e.target.checked })} />
          <span className="box">{v.once && <Icon name="check" size={14} stroke={2} />}</span>
          <span>Only once, in a specific year. Otherwise we remind you every year.</span>
        </label>
        {v.once && (
          <label className="field">
            <span className="label">Year</span>
            <select className="input" value={v.y} onChange={(e) => setV({ ...v, y: +e.target.value })}>
              {Array.from({ length: 6 }, (_, i) => <option key={i} value={thisYear + i}>{thisYear + i}</option>)}
            </select>
          </label>
        )}
        <fieldset className="remind-by">
          <legend><span className="label">Remind me by</span><span className="rb-hint">Choose one or both.</span></legend>
          {[['push', 'Push notifications', 'On this phone, even when the app is closed. Your phone asks for permission the first time.'], ['email', 'Email', 'To the address on your account.']].map(([k, t, d]) => (
            <button key={k} type="button" className="list-row" role="switch" aria-checked={!!v[k]} onClick={() => setV({ ...v, [k]: !v[k] })}>
              <div className="grow"><div>{t}</div><div className="sub">{d}</div></div>
              <span className={'switch' + (v[k] ? ' is-on' : '')} />
            </button>
          ))}
          {!anyChannel && <div className="err">Choose at least one way to be reminded.</div>}
          {IS_PREVIEW && <p className="small muted" style={{ margin: '8px 0 0' }}>In this preview, push notifications and emails are simulated. No permission is requested and nothing is sent.</p>}
        </fieldset>
        {v.d > daysIn && <div className="err">That day doesn’t exist in {MONTHS[v.m - 1]}{v.once ? ' ' + v.y : ''}.</div>}
        {past && <div className="err">That date has already passed.</div>}
        {!v.name.trim() && <p className="small muted" id="gift-need" style={{ margin: 0 }}>Add a first name to save this date.</p>}
        <Button block disabled={!valid} aria-describedby={!v.name.trim() ? 'gift-need' : undefined} onClick={() => onSave(v)}>{v.id ? 'Save changes' : 'Save date'}</Button>
        {v.id && <Button block variant="text" onClick={() => onDelete(v.id)}>Remove this date</Button>}
      </div>
    </Sheet>
  );
}
