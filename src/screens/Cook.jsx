import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { useNav } from '../nav.jsx';
import { TopBar, Button, Icon, Chip, useToast, DemoNote, PhotoSlot, ConfirmTap, Sheet, Art } from '../ui.jsx';
import { FamilyView } from './Family.jsx';
import { iso, fromIso, DAY } from '../lib.js';
import { IS_PREVIEW } from '../data/links.js';
import { rhythm, rhythmLine, cookedOn, MILESTONES } from '../rhythm.js';
import { notifyOf } from '../notify.js';
import { askPermission } from '../push.js';
import { AssistantCard, localMatches } from './Assistant.jsx';
import spineM from '../media/product/yndarena-board-spine-m.webp';
import spineV from '../media/product/yndarena-board-spine-v.webp';
import spineC from '../media/product/yndarena-board-spine-c.webp';

// Each board shown by its own engraved spine, cut from the set's product reference (owner, 2026-11-10).
// To be replaced by photos of the real set.
const SPINE = { m: spineM, v: spineV, c: spineC };
import {
  RECIPES, AISLES, BOARDS, BOARD_ORDER, STAPLES, SAFE, LEFTOVERS, DIETS, AVOID, TIMES,
  byId, fits, pickDinners, ingText, qtyText, unitText, listQty, familyList, itemKey, parseLine, familyUnchecked, familyConflicts,
} from '../data/recipes.js';

// Cook (v12): plan the week's dinners, get one shopping list, prep with the right board.
// Plans are picked from Yndarena's own recipes by simple rules (diet, foods to avoid, time, no same protein two
// nights in a row). The kitchen assistant (v17, Assistant.jsx) plans by chat from the same library; it never writes recipes.

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DIET_LABEL = { meat: 'Meat', fish: 'Fish', vegetarian: 'Vegetarian', vegan: 'Vegan' };
const CONTAINS_LABEL = { gluten: 'gluten', dairy: 'dairy', egg: 'eggs', soy: 'soy', fish: 'fish', shellfish: 'shellfish', peanut: 'peanuts', treenut: 'tree nuts', sesame: 'sesame' };
const DEFAULT_PREFS = { people: 4, diet: 'all', avoid: [], maxTime: 45 };

export const cookOf = (user) => user.cook || {};
const next7 = (today) => Array.from({ length: 7 }, (_, i) => new Date(today.getTime() + i * DAY));
export function tonight(user, today) {
  const p = cookOf(user).plan;
  const d = p?.days?.find((x) => x.date === iso(today) && x.id);
  return d ? byId(d.id) : null;
}
function activePlan(user, today) {
  const p = cookOf(user).plan;
  if (!p?.days?.length) return null;
  const last = p.days[p.days.length - 1].date;
  return last >= iso(today) ? p : null;
}

// ---------- Tab root ----------
export default function Cook() {
  const { user, today } = useStore();
  const nav = useNav();
  const plan = activePlan(user, today);
  const people = cookOf(user).prefs?.people || 4;
  return (
    <div className="cook">
      <header className="care-head pad">
        <h1 className="display-l">Cook</h1>
      </header>
      {tonight(user, today) && <section className="pad" aria-label="Tonight" style={{ marginBottom: 18 }}><div className="section-label"><span>Tonight</span></div><TonightCard r={tonight(user, today)} /></section>}
      <div className="pad"><AssistantCard planned={!!plan} /></div>
      {plan ? <WeekPlan plan={plan} people={people} /> : (
        <section className="pad cook-start">
          <Button block variant="ghost" onClick={() => nav.push('cook-setup')}>Plan by hand</Button>
        </section>
      )}
      <div className="pad">
        <button className="cook-browse" onClick={() => nav.push('recipes')}><span className="cb-l"><Art name="cook" size={32} />All dinners</span><Icon name="chevron" size={16} /></button>
        <button className="cook-browse is-next" onClick={() => nav.push('family')}><span className="cb-l"><Art name="family-recipes" size={32} />Family recipes{familyList().length ? ` · ${familyList().length}` : ''}</span><Icon name="chevron" size={16} /></button>
      </div>
    </div>
  );
}

// All dinners, behind one link: browsing is not the main job of Cook.
export function Recipes() {
  const { user } = useStore();
  const nav = useNav();
  const people = cookOf(user).prefs?.people || 4;
  const [filter, setFilter] = useState('all');
  const list = RECIPES.filter((r) => filter === 'all' || (filter === 'quick' ? r.time <= 20 : r.diet === filter)).sort((a, b) => (filter === 'quick' ? a.time - b.time : 0));
  return (
    <>
      <TopBar title="All dinners" />
      <section className="pad cook-all" aria-label="All dinners">
        <div className="g-types">
          {[['all', 'All'], ['quick', '20 min or less'], ['meat', 'Meat'], ['fish', 'Fish'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan']].map(([id, l]) => <Chip key={id} active={filter === id} onClick={() => setFilter(id)}>{l}</Chip>)}
        </div>
        <div className="cook-rows">
          {list.map((r) => <RecipeRow key={r.id} r={r} onOpen={() => nav.push('recipe', { id: r.id, people })} />)}
        </div>
      </section>
    </>
  );
}

function RecipeRow({ r, onOpen, right }) {
  return (
    <button className="cook-row" onClick={onOpen}>
      <span className={'cook-dot is-' + r.diet} aria-hidden="true" />
      <span className="grow">
        <span className="cook-row-t">{r.name}</span>
        <span className="cook-row-s">{r.family ? `Family recipe${r.time ? ` · ${r.time} min` : ''}` : `${r.time} min`}</span>
      </span>
      {right || <Icon name="chevron" size={16} />}
    </button>
  );
}

function WeekPlan({ plan, people }) {
  const { updateUser, today, user } = useStore();
  const nav = useNav();
  const toast = useToast();
  const prefs = { ...DEFAULT_PREFS, ...cookOf(user).prefs };
  const items = useMemo(() => shoppingItems(plan, people), [plan, people]);
  const have = cookOf(user).have || {};
  const toBuy = items.filter((i) => !i.staple && !have[i.key]).length;
  const [swapIdx, setSwapIdx] = useState(null);
  const useFamily = (idx, id) => { updateUser((u) => { u.cook.plan.days[idx].id = id; }); setSwapIdx(null); toast(`${byId(id).name.split(' with ')[0]} is on ${DOW_LONG[fromIso(plan.days[idx].date).getUTCDay()]}.`); };
  const swap = (idx) => {
    const ids = plan.days.map((d) => d.id);
    const keep = ids.map((id, i) => (i === idx ? null : id));
    const seed = (plan.seed || 1) + ':' + idx + ':' + Date.now();
    const out = pickDinners(prefs, ids.length, seed, keep);
    if (!out[idx] || out[idx] === ids[idx]) { toast('No other dinner fits your choices.'); return; }
    updateUser((u) => { u.cook.plan.days[idx].id = out[idx]; });
    setSwapIdx(null);
  };
  return (
    <section className="pad cook-week" aria-label="This week">
      <NudgeAsk />
      <RhythmCard />
      <div className="row-between" style={{ marginTop: 18 }}>
        <div className="section-label"><span>This week</span></div>
      </div>
      <div className="cook-rows">
        {plan.days.map((d, i) => {
          const r = byId(d.id); const date = fromIso(d.date);
          const isToday = d.date === iso(today);
          return (
            <div key={d.date} className={'cook-night' + (isToday ? ' is-today' : '')}>
              <div className="cook-day"><span>{isToday ? 'Tonight' : DOW[date.getUTCDay()]}</span><small>{date.getUTCDate()}</small></div>
              {r ? <RecipeRow r={r} onOpen={() => nav.push('recipe', { id: r.id, people })} right={<span />} /> : <button className="cook-row is-empty grow" onClick={() => setSwapIdx(i)}>Open night. Pick a dinner</button>}
              {r && cookedOn(user, d.date, r.id)
                ? <span className="cook-done" aria-label="Cooked"><Icon name="check" size={18} /></span>
                : <button className="cook-swap" aria-label={`Swap ${DOW_LONG[date.getUTCDay()]}’s dinner`} onClick={() => setSwapIdx(i)}><Icon name="shuffle" size={18} /></button>}
            </div>
          );
        })}
      </div>
      <Sheet open={swapIdx !== null} onClose={() => setSwapIdx(null)} title="Change this dinner">
        {/* v20: pick the exact dinner. Only the ones that fit the plan's choices and aren't already in the week. */}
        {swapIdx !== null && (() => {
          const inWeek = new Set(plan.days.map((d) => d.id));
          const opts = RECIPES.filter((r) => fits(r, prefs) && !inWeek.has(r.id)).sort((a, b) => a.time - b.time);
          return (
            <>
              {opts.length > 1 && <Button block variant="ghost" icon="shuffle" onClick={() => swap(swapIdx)}>Surprise me</Button>}
              <div className="section-label" style={{ marginTop: opts.length > 1 ? 18 : 0 }}><span>Dinners that fit · {opts.length}</span></div>
              {opts.length ? <div className="cook-rows">{opts.map((r) => <RecipeRow key={r.id} r={r} onOpen={() => useFamily(swapIdx, r.id)} right={<span />} />)}</div>
                : <><p className="small" style={{ marginTop: 4 }}>Every dinner that fits your choices is already in your week.</p>
                  <Button block variant="ghost" small onClick={() => { setSwapIdx(null); nav.push('cook-setup'); }}>Change your choices</Button></>}
            </>
          );
        })()}
        {familyList().length > 0 && <div className="section-label" style={{ marginTop: 18 }}><span>From your family</span></div>}
        <div className="cook-rows">
          {familyList().map((f) => {
            const clash = familyConflicts(f, prefs).map((a) => AVOID.find(([id]) => id === a)[1].toLowerCase());
            const unknown = familyUnchecked(f, prefs);
            const note = clash.length ? `Has ${clash.join(', ')}, which this plan leaves out` : unknown.length ? `Not checked: ${unknown.join(', ')}` : !f.lines.length ? 'No ingredients saved' : null;
            return (
              <button key={f.id} className={'cook-row' + (clash.length ? ' is-blocked' : '')} disabled={!!clash.length} onClick={() => useFamily(swapIdx, f.id)}>
                <span className="cook-dot is-family" aria-hidden="true" />
                <span className="grow">
                  <span className="cook-row-t">{f.name}</span>
                  <span className="cook-row-s">{f.time ? `${f.time} min` : 'Family recipe'}</span>
                  {note && <span className={'cook-row-warn' + (clash.length ? '' : ' is-check')}>{!clash.length && unknown.length ? <Icon name="info" size={13} /> : null}{note}</span>}
                </span>
              </button>
            );
          })}
        </div>
        {familyList().length > 0 && (prefs.avoid.length > 0 || prefs.diet !== 'all') && <p className="small muted" style={{ marginTop: 10 }}>Family recipes are checked only for what you marked in them. Edit a recipe to say what it contains.</p>}
      </Sheet>
      <div className="cook-actions">
        <Button block onClick={() => nav.push('shopping')}>Shopping list · {toBuy} to buy</Button>
        <div className="row" style={{ gap: 8 }}>
          <Button small variant="ghost" className="grow" onClick={() => nav.push('prep')}>Prep ahead</Button>
          <Button small variant="ghost" className="grow" onClick={() => nav.push('cook-setup')}>Change plan</Button>
        </div>
        {/* Two taps, so a plan isn't lost by accident. The shopping list goes with it; your own items stay. */}
        <ConfirmTap onConfirm={() => { updateUser((u) => { delete u.cook.plan; u.cook.have = {}; }); toast('Plan deleted.'); }}
          render={(armed, tap) => <Button block variant="text" onClick={tap}>{armed ? 'Tap again to delete' : 'Delete plan'}</Button>} />
      </div>
    </section>
  );
}

// ---------- Tonight (v20, 2026-12-09) ----------
// The dinner of the day comes first, with one clear action: start cooking. If the day changed, two ways out that
// never need the assistant: something quicker that still fits the plan, or a dinner from what is already at home.
export function setTonightDinner(u, id, today) {
  u.cook = u.cook || {};
  const day = iso(today);
  const p = u.cook.plan;
  if (p?.days?.length && p.days[p.days.length - 1].date >= day) {
    const d = p.days.find((x) => x.date === day);
    if (d) d.id = id; else { p.days.push({ date: day, id }); p.days.sort((a, b) => (a.date < b.date ? -1 : 1)); }
  } else {
    u.cook.plan = { seed: Date.now(), createdAt: day, days: [{ date: day, id }] };
    u.cook.have = {};
  }
}
export function TonightCard({ r }) {
  const { user, updateUser, today } = useStore();
  const nav = useNav();
  const toast = useToast();
  const [sheet, setSheet] = useState(null); // 'quick' | 'have'
  const [have, setHave] = useState('');
  const people = cookOf(user).prefs?.people || 4;
  const prefs = { ...DEFAULT_PREFS, ...cookOf(user).prefs };
  const inWeek = new Set((cookOf(user).plan?.days || []).map((d) => d.id));
  const quick = RECIPES.filter((x) => x.time <= Math.min(20, (r?.time || 99) - 5) && fits(x, { ...prefs, maxTime: 999 }) && !inWeek.has(x.id)).sort((a, b) => a.time - b.time).slice(0, 4);
  const found = have.trim().length > 2 ? localMatches(have, 6).filter((x) => x.family || fits(x, { ...prefs, maxTime: 999 })) : [];
  const choose = (x) => {
    updateUser((u) => setTonightDinner(u, x.id, today));
    setSheet(null); setHave('');
    toast(`Tonight: ${x.name}.`);
  };
  const open = (x) => nav.switchTab('cook', { name: 'recipe', params: { id: x.id, people } });
  return (
    <div className="tonight">
      {r ? (
        <>
          <button className="tonight-main" onClick={() => open(r)}>
            <span className="round-ico is-3d"><Art name="cook" size={34} /></span>
            <span className="grow"><span className="tonight-t">{r.name}</span><span className="small">{r.time ? `${r.time} min · ` : ''}{people} {people === 1 ? 'person' : 'people'}</span></span>
          </button>
          <Button block onClick={() => open(r)}>Start cooking</Button>
        </>
      ) : null}
      <div className="tonight-alt">
        <Button small variant="ghost" className="grow" onClick={() => setSheet('quick')}>{r ? 'Something quicker' : 'Quick dinner'}</Button>
        <Button small variant="ghost" className="grow" onClick={() => setSheet('have')}>Use what I have</Button>
      </div>
      <Sheet open={sheet === 'quick'} onClose={() => setSheet(null)} title={r ? 'Something quicker tonight' : 'A quick dinner tonight'}>
        {quick.length ? (
          <>
            <p className="small muted" style={{ marginTop: 0 }}>20 minutes or less, with your plan’s choices.</p>
            <div className="cook-rows">{quick.map((x) => <RecipeRow key={x.id} r={x} onOpen={() => choose(x)} right={<span className="small">Use</span>} />)}</div>
          </>
        ) : <p className="body" style={{ marginTop: 0 }}>Nothing quicker fits your plan’s choices. Try “Use what I have”.</p>}
      </Sheet>
      <Sheet open={sheet === 'have'} onClose={() => setSheet(null)} title="What do you have?">
        <input className="input" value={have} maxLength={120} placeholder="Chicken, rice, peppers" aria-label="What you have at home" onChange={(e) => setHave(e.target.value)} />
        <p className="small muted" style={{ margin: '8px 0 0' }}>Dinners from Yndarena and your family recipes that use it. Works without a connection.</p>
        {have.trim().length > 2 && (found.length
          ? <div className="cook-rows" style={{ marginTop: 8 }}>{found.map((x) => <RecipeRow key={x.id} r={x} onOpen={() => choose(x)} right={<span className="small">Use</span>} />)}</div>
          : <p className="body">No dinner uses that yet. Try one main ingredient, like chicken or beans.</p>)}
      </Sheet>
    </div>
  );
}

// The right moment to ask for notifications: right after the first plan, when a reminder clearly helps.
// Asked once; “Not now” is remembered, and it can always be turned on in Your Home → Notifications.
function NudgeAsk() {
  const { user, updateUser } = useStore();
  const toast = useToast();
  const n = notifyOf(user);
  if (n.asked) return null;
  const done = (permission) => updateUser((u) => { u.notify = { ...notifyOf(u), asked: true, permission }; });
  return (
    <div className="nudge-ask">
      <div className="nudge-t">A nudge on cooking nights?</div>
      <p className="small" style={{ margin: '4px 0 12px' }}>Tonight’s dinner at 4:30 PM, and a reminder to plan on Sundays at 10 AM. At most one a day.</p>
      <div className="row" style={{ gap: 8 }}>
        <Button small className="grow" onClick={async () => { const r = await askPermission(); done(r); toast(r === 'granted' ? 'Notifications are on.' : r === 'ios-install' ? 'On iPhone, add Yndarena to your Home Screen first.' : 'You can turn them on in Your Home.'); }}>Turn on</Button>
        <Button small variant="ghost" className="grow" onClick={() => done('default')}>Not now</Button>
      </div>
    </div>
  );
}

// The week's rhythm: three dots for the goal, the run of weeks beside it. Quiet, no fireworks.
export function RhythmCard() {
  const { user, today } = useStore();
  const r = rhythm(user, today);
  return (
    <div className="rhythm" aria-label={`${r.count} of ${r.goal} dinners cooked this week`}>
      <div className="rhythm-dots" aria-hidden="true">
        {Array.from({ length: Math.max(r.goal, r.count) }, (_, i) => <span key={i} className={i < r.count ? 'on' : ''} />)}
      </div>
      <div className="grow">
        <div className="rhythm-t">{r.met ? 'This week counts' : `${r.count} of ${r.goal} dinners this week`}</div>
        <div className="rhythm-s">{r.streak >= 1 ? `${r.streak} ${r.streak === 1 ? 'week' : 'weeks'} in a row` : 'Cook 3 dinners to start your rhythm'}</div>
      </div>
    </div>
  );
}

// ---------- Plan setup ----------
export function CookSetup() {
  const { user, updateUser, today } = useStore();
  const nav = useNav();
  const toast = useToast();
  const prev = { ...DEFAULT_PREFS, ...cookOf(user).prefs };
  const [people, setPeople] = useState(prev.people);
  const [diet, setDiet] = useState(prev.diet);
  const [avoid, setAvoid] = useState(prev.avoid);
  // A saved limit that isn't one of the suggestions is a custom one (an old “Any” becomes 60 min, which every dinner fits).
  const startCustom = !TIMES.some(([v]) => v === prev.maxTime);
  const [custom, setCustom] = useState(startCustom);
  const savedCustom = prev.maxTime >= 999 ? 60 : prev.maxTime;
  const [customMin, setCustomMin] = useState(startCustom ? savedCustom : 60);
  const [maxTime, setMaxTime] = useState(startCustom ? savedCustom : prev.maxTime);
  const days = next7(today);
  const prevDays = activePlan(user, today)?.days.map((d) => d.date);
  const [picked, setPicked] = useState(() => new Set(prevDays || days.filter((d) => d.getUTCDay() >= 1 && d.getUTCDay() <= 5).map(iso)));
  const prefs = { people, diet, avoid, maxTime };
  const pool = RECIPES.filter((r) => fits(r, prefs)).length;
  const toggleDay = (k) => setPicked((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const toggleAvoid = (a) => setAvoid((s) => (s.includes(a) ? s.filter((x) => x !== a) : [...s, a]));
  const dates = days.map(iso).filter((k) => picked.has(k));
  const make = () => {
    const seed = Date.now();
    const ids = pickDinners(prefs, dates.length, seed);
    updateUser((u) => {
      u.cook = u.cook || {};
      u.cook.prefs = prefs;
      u.cook.plan = { seed, createdAt: iso(today), days: dates.map((date, i) => ({ date, id: ids[i] })) };
      u.cook.have = {};
    });
    const n = ids.filter(Boolean).length, open = dates.length - n;
    toast(open ? `${n} ${n === 1 ? 'dinner' : 'dinners'} planned. ${open} ${open === 1 ? 'night is' : 'nights are'} open.` : `${n} ${n === 1 ? 'dinner' : 'dinners'} planned.`);
    nav.pop();
  };
  return (
    <>
      <TopBar title="Plan my week" />
      <div className="pad g-create cook-setup">
        <div className="g-q">Which nights?</div>
        <div className="cook-days">
          {days.map((d) => { const k = iso(d); return (
            <button key={k} className={'cook-daychip' + (picked.has(k) ? ' is-active' : '')} aria-pressed={picked.has(k)} onClick={() => toggleDay(k)}>
              <span>{DOW[d.getUTCDay()]}</span><strong>{d.getUTCDate()}</strong>
            </button>
          ); })}
        </div>
        <div className="g-q">For how many people?</div>
        <div className="stepper" role="group" aria-label="Number of people">
          <button onClick={() => setPeople(Math.max(1, people - 1))} aria-label="Fewer people"><Icon name="minus" size={18} /></button>
          <span aria-live="polite">{people} {people === 1 ? 'person' : 'people'}</span>
          <button onClick={() => setPeople(Math.min(12, people + 1))} aria-label="More people"><Icon name="plus" size={18} /></button>
        </div>
        <div className="g-q">What do you eat?</div>
        <div className="g-types">{DIETS.map(([id, l]) => <Chip key={id} active={diet === id} onClick={() => setDiet(id)}>{l}</Chip>)}</div>
        <div className="g-q">Anything to leave out?</div>
        <div className="g-types">{AVOID.map(([id, l]) => <Chip key={id} active={avoid.includes(id)} onClick={() => toggleAvoid(id)}>{l}</Chip>)}</div>
        <p className="small muted" style={{ marginTop: 8 }}>Check labels for allergies.</p>
        <div className="g-q">Time to cook</div>
        <div className="g-types">
          {TIMES.map(([v, l]) => <Chip key={v} active={!custom && maxTime === v} onClick={() => { setCustom(false); setMaxTime(v); }}>{l}</Chip>)}
          <Chip active={custom} onClick={() => { setCustom(true); setMaxTime(customMin); }}>Custom</Chip>
        </div>
        {custom && (
          <div className="stepper" role="group" aria-label="Most minutes to cook" style={{ marginTop: 12 }}>
            <button onClick={() => { const v = Math.max(15, customMin - 5); setCustomMin(v); setMaxTime(v); }} aria-label="Fewer minutes"><Icon name="minus" size={18} /></button>
            <span aria-live="polite">Up to {customMin} min</span>
            <button onClick={() => { const v = Math.min(180, customMin + 5); setCustomMin(v); setMaxTime(v); }} aria-label="More minutes"><Icon name="plus" size={18} /></button>
          </div>
        )}
        {pool < dates.length && <p className="small" style={{ marginTop: 18 }}>Only {pool} {pool === 1 ? 'dinner fits' : 'dinners fit'}. The other {dates.length - pool} {dates.length - pool === 1 ? 'night stays' : 'nights stay'} open for a family recipe, or loosen a filter.</p>}
        <Button block style={{ marginTop: 10 }} disabled={!dates.length || !pool} onClick={make}>{!dates.length ? 'Pick at least one night' : pool < dates.length ? `Plan ${pool} of ${dates.length} nights` : `Plan ${dates.length} ${dates.length === 1 ? 'dinner' : 'dinners'}`}</Button>
      </div>
    </>
  );
}

// ---------- Recipe ----------
// “Cooked it”: one tap logs tonight's dinner. It feeds the weekly rhythm; a tap again undoes it.
export function CookedButton({ r }) {
  const { user, updateUser, today } = useStore();
  const toast = useToast();
  const day = iso(today);
  const done = cookedOn(user, day, r.id);
  const toggle = () => {
    const before = rhythm(user, today);
    updateUser((u) => {
      u.cook = u.cook || {};
      const log = u.cook.cooked || [];
      u.cook.cooked = done ? log.filter((c) => !(c.date === day && c.id === r.id)) : [...log, { date: day, id: r.id }];
    });
    if (done) { toast('Unmarked.'); return; }
    const count = before.count + 1, goal = before.goal;
    if (count === goal) return; // the week and its milestones get a celebration, not a toast
    if (count < goal) toast(`${count} of ${goal} dinners this week.`);
    else toast(`${count} dinners this week.`);
  };
  return done
    ? <Button block variant="ghost" icon="check" onClick={toggle}>Cooked today</Button>
    : <Button block onClick={toggle}>Cooked it</Button>;
}

export function Recipe({ params }) {
  const r = byId(params.id);
  const [people, setPeople] = useState(params.people || 4);
  if (r?.family) return <FamilyView r={r} spines={SPINE} Cooked={CookedButton} />;
  if (!r) return <><TopBar title="Recipe" /><p className="pad">This recipe is no longer in the app.</p></>;
  const scale = people / r.servings;
  const boards = BOARD_ORDER.filter((b) => r.prep[b]?.length);
  return (
    <>
      <TopBar title="Recipe" />
      <article className="pad recipe">
        <PhotoSlot shot={`${r.name}, plated at home, with the board it was prepped on.`} ratio="4 / 3" />
        <div className="eyebrow" style={{ marginTop: 16 }}>{DIET_LABEL[r.diet]} · {r.time} min</div>
        <h1 className="display-m" style={{ marginTop: 6 }}>{r.name}</h1>
        {r.contains.length > 0 && <p className="small" style={{ marginTop: 8 }}>Contains {r.contains.map((c) => CONTAINS_LABEL[c]).join(', ')}.</p>}

        <div className="row-between" style={{ marginTop: 18 }}>
          <span className="g-q" style={{ margin: 0 }}>Serves</span>
          <div className="stepper" role="group" aria-label="Servings">
            <button onClick={() => setPeople(Math.max(1, people - 1))} aria-label="Fewer servings"><Icon name="minus" size={18} /></button>
            <span aria-live="polite">{people}</span>
            <button onClick={() => setPeople(Math.min(12, people + 1))} aria-label="More servings"><Icon name="plus" size={18} /></button>
          </div>
        </div>

        <section className="recipe-sec">
          <h2 className="h2">Prep with your boards</h2>
          <div style={{ height: 8 }} />
          {boards.map((b) => (
            <div key={b} className={'board-block is-' + b}>
              <img className="board-spine" src={SPINE[b]} alt={`${BOARDS[b].name} board`} width="1215" height="96" decoding="async" />
              <ul>{r.prep[b].map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          ))}
        </section>

        <section className="recipe-sec">
          <h2 className="h2">Ingredients</h2>
          <ul className="ing-list">{r.ing.map((x) => <li key={x[2]}>{ingText(x, scale)}{x[4] ? <span className="muted">, {x[4]}</span> : null}</li>)}</ul>
        </section>

        <section className="recipe-sec">
          <h2 className="h2">Steps</h2>
          <ol className="step-list">{r.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </section>

        {r.safe && <section className="recipe-sec recipe-safe"><p className="small"><Icon name="info" size={14} /> {SAFE[r.safe]}</p></section>}
        <div style={{ marginTop: 22 }}><CookedButton r={r} /></div>
      </article>
    </>
  );
}

// ---------- Shopping list ----------
// v20 (2026-12-09): one line per thing to buy. "1 egg" and "8 eggs" add up; a family line that names the same thing
// ("3 cloves garlic") joins Yndarena's line; what can't be added up is shown next to it, never as a second garlic.
// A family recipe with no ingredients saved is listed apart, so the list never looks complete when it isn't.
export function shoppingItems(plan, people) {
  const map = new Map();
  const family = [];
  for (const d of plan.days) {
    const r = byId(d.id); if (!r) continue;
    if (r.family) { family.push(r); continue; }
    const scale = people / r.servings;
    for (const [q, u, item, aisle] of r.ing) {
      const key = itemKey(item) + '|' + u;
      const cur = map.get(key) || { key, item, unit: u, aisle, q: 0, staple: STAPLES.has(item), for: new Set(), also: [] };
      if (q * scale > 1 && /s$/.test(item) && !/s$/.test(cur.item)) cur.item = item; // keep the plural form for the line
      cur.q += q * scale; cur.for.add(r.name);
      map.set(key, cur);
    }
  }
  for (const r of family) {
    for (const line of r.lines) {
      const p = parseLine(line);
      const k = itemKey(p.item);
      const same = p.q && map.get(k + '|' + p.unit);
      const named = same || [...map.values()].find((x) => x.key.split('|')[0] === k);
      if (same) { same.q += p.q; same.for.add(r.name); continue; }
      if (named) { named.also.push(line); named.for.add(r.name); continue; }
      const key = 'fam|' + k + '|' + p.unit;
      const cur = map.get(key) || { key, item: line, unit: '', aisle: 'O', q: 0, staple: false, free: true, for: new Set(), also: [] };
      if (cur.item !== line) cur.also.push(line);
      cur.for.add(r.name);
      map.set(key, cur);
    }
  }
  const items = [...map.values()].map((x) => ({ ...x, q: x.free ? 0 : listQty(x.q, x.unit), for: [...x.for] }));
  // Plural or singular by the final amount: 1 egg, 9 eggs.
  for (const i of items) if (!i.unit && !i.free && i.aisle !== 'S') i.item = i.q > 1 ? plural(i.item) : singular(i.item);
  items.missing = [...new Map(family.filter((r) => !r.lines.length).map((r) => [r.id, r])).values()];
  return items;
}
const lastWord = (w, f) => w.replace(/(\S+)$/, (x) => f(x));
const singular = (w) => (w.includes('(') ? w : lastWord(w, (x) => x.replace(/ies$/, 'y').replace(/(tomato|potato)es$/, '$1').replace(/(ch|sh)es$/, '$1').replace(/([^s])s$/, '$1')));
const plural = (w) => (w.includes('(') || /s$/.test(w) ? w : lastWord(w, (x) => (/[^aeiou]y$/.test(x) ? x.slice(0, -1) + 'ies' : /(tomato|potato)$/.test(x) ? x + 'es' : /(ch|sh)$/.test(x) ? x + 'es' : x + 's')));
// Spices, oils and staples are bought by the jar or bottle: name only, no added-up teaspoons.
const itemLine = (i) => {
  const base = i.free || i.aisle === 'S' || i.staple ? i.item[0].toUpperCase() + i.item.slice(1) : [qtyText(i.q), unitText(i.q, i.unit), i.item].filter(Boolean).join(' ');
  return i.also?.length ? `${base}, plus ${i.also.join(', ')}` : base;
};

export function Shopping() {
  const { user, updateUser, today } = useStore();
  const toast = useToast();
  const nav = useNav();
  const plan = activePlan(user, today);
  const people = cookOf(user).prefs?.people || 4;
  const have = cookOf(user).have || {};
  const extra = cookOf(user).extra || [];
  const [text, setText] = useState('');
  const items = useMemo(() => (plan ? shoppingItems(plan, people) : []), [plan, people]);
  if (!plan) return <><TopBar title="Shopping list" /><p className="pad body">Plan your week first, and the list builds itself.</p></>;
  const toggle = (k) => updateUser((u) => { u.cook.have = u.cook.have || {}; u.cook.have[k] = !u.cook.have[k]; });
  const addExtra = () => { const t = text.trim(); if (!t) return; updateUser((u) => { u.cook.extra = [...(u.cook.extra || []), { id: 'x' + Date.now(), text: t }]; }); setText(''); };
  const removeExtra = (id) => updateUser((u) => { u.cook.extra = (u.cook.extra || []).filter((x) => x.id !== id); });
  const buy = items.filter((i) => !i.staple);
  const staples = items.filter((i) => i.staple);
  const left = buy.filter((i) => !have[i.key]);
  const share = async () => {
    const lines = AISLES.flatMap(([a, label]) => { const xs = left.filter((i) => i.aisle === a); return xs.length ? [label.toUpperCase(), ...xs.map((i) => '- ' + itemLine(i)), ''] : []; });
    const body = ['Shopping list', '', ...lines, ...extra.map((x) => '- ' + x.text)].join('\n');
    try { if (navigator.share) await navigator.share({ title: 'Shopping list', text: body }); else { await navigator.clipboard.writeText(body); toast('List copied.'); } } catch (e) { /* closed */ }
  };
  return (
    <>
      <TopBar title="Shopping list" right={<button className="link" onClick={share}>Share</button>} />
      <div className="pad shop">
        <p className="small" style={{ marginTop: 0 }}>{left.length} to buy</p>
        {items.missing?.map((r) => (
          <div key={r.id} className="shop-missing" role="note">
            <Icon name="info" size={16} />
            <span className="grow"><strong>{r.name}</strong> has no ingredients saved, so nothing for it is on this list.</span>
            <button className="link" onClick={() => nav.push('family-edit', { id: r.id })}>Add them</button>
          </div>
        ))}
        {AISLES.map(([a, label]) => {
          const xs = buy.filter((i) => i.aisle === a);
          if (!xs.length) return null;
          return (
            <section key={a} className="shop-sec">
              <h2 className="label">{label}</h2>
              {xs.map((i) => <ShopRow key={i.key} i={i} done={!!have[i.key]} onToggle={() => toggle(i.key)} />)}
            </section>
          );
        })}
        <section className="shop-sec">
          <h2 className="label">Check you have</h2>
          {staples.map((i) => <ShopRow key={i.key} i={i} done={!!have[i.key]} onToggle={() => toggle(i.key)} />)}
        </section>
        <section className="shop-sec">
          <h2 className="label">Your own items</h2>
          {extra.map((x) => (
            <div key={x.id} className="shop-row"><span className="grow">{x.text}</span><button className="link" onClick={() => removeExtra(x.id)}>Remove</button></div>
          ))}
          <div className="row" style={{ gap: 8, marginTop: 8 }}>
            <input className="input grow" value={text} maxLength={60} placeholder="Coffee, paper towels…" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addExtra()} aria-label="Add your own item" />
            <Button small variant="ghost" disabled={!text.trim()} onClick={addExtra}>Add</Button>
          </div>
        </section>
      </div>
    </>
  );
}
function ShopRow({ i, done, onToggle }) {
  return (
    <label className={'shop-row check' + (done ? ' is-done' : '')}>
      <input type="checkbox" checked={done} onChange={onToggle} />
      <span className="box">{done && <Icon name="check" size={14} stroke={2} />}</span>
      <span className="grow"><span className="shop-t">{itemLine(i)}</span>{i.for.length > 1 && <span className="shop-s">For {i.for.length} dinners</span>}</span>
    </label>
  );
}

// ---------- Prep ahead ----------
export function Prep() {
  const { user, today } = useStore();
  const plan = activePlan(user, today);
  if (!plan) return <><TopBar title="Prep ahead" /><p className="pad body">Plan your week first.</p></>;
  // Only the next three dinners: cut vegetables are best used within a couple of days.
  const soon = plan.days.filter((d) => d.date >= iso(today)).slice(0, 3).map((d) => ({ d, r: byId(d.id) })).filter((x) => x.r && x.r.ahead.length);
  return (
    <>
      <TopBar title="Prep ahead" />
      <div className="pad prep">
        <p className="body" style={{ marginTop: 0 }}>Vegetables only. Meat and fish on the day.</p>
        {soon.length === 0 && <p className="small">Nothing to prep ahead for your next dinners.</p>}
        {soon.map(({ d, r }) => {
          const date = fromIso(d.date);
          return (
            <section key={d.date} className="prep-sec">
              <div className="eyebrow">{d.date === iso(today) ? 'Tonight' : DOW_LONG[date.getUTCDay()]}</div>
              <h2 className="prep-t">{r.name}</h2>
              <ul>{r.ahead.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
          );
        })}
        <p className="small muted" style={{ marginTop: 16 }}>Keep it covered in the fridge.</p>
      </div>
    </>
  );
}
