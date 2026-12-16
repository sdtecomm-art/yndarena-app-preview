import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { useNav } from '../nav.jsx';
import { TopBar, Button, Icon, Chip, useToast, DemoNote, PhotoSlot, ConfirmTap, Sheet, Art, OffTabLink, IconButton, hasArt } from '../ui.jsx';
import { FamilyView } from './Family.jsx';
import { iso, fromIso, DAY, fmtShort } from '../lib.js';
import { IS_PREVIEW } from '../data/links.js';
import { rhythm, rhythmLine, cookedOn, MILESTONES } from '../rhythm.js';
import { notifyOf } from '../notify.js';
import { askPermission } from '../push.js';
import { AssistantCard, localMatches } from './Assistant.jsx';
import spineM from '../media/product/yndarena-board-spine-m.webp';
import spineV from '../media/product/yndarena-board-spine-v.webp';
import spineC from '../media/product/yndarena-board-spine-c.webp';

import { COST } from '../data/cost.js';
import { NutritionCard, CookedLog, RateSheet, AddIngredientsSheet, CookMode } from './RecipeExtras.jsx';
import { DIMS, DIM, POPULAR, LEGACY, matchSel, selCount, optLabel, timeText, MEALS, mealLabel } from '../data/explore.js';

// Each board shown by its own engraved spine, cut from the set's product reference (owner, 2026-11-10).
// To be replaced by photos of the real set.
const SPINE = { m: spineM, v: spineV, c: spineC };
import {
  RECIPES, AISLES, BOARDS, BOARD_ORDER, STAPLES, SAFE, LEFTOVERS, DIETS, AVOID, TIMES,
  byId, fits, pickDinners, isDinner, ingText, qtyText, unitText, listQty, familyList, itemKey, parseLine, familyUnchecked, familyConflicts,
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
export function activePlan(user, today) {
  const p = cookOf(user).plan;
  if (!p?.days?.length) return null;
  const last = p.days[p.days.length - 1].date;
  return last >= iso(today) ? p : null;
}

// ---------- Tab root ----------
// ---------- Saves (v21, 2026-12-09, owner) ----------
// Saving is the strongest signal we have: someone saves a dinner because it looks good to them. The saves stay on
// the account; in production they are also counted per recipe, so the most saved dinners can lead Discover.
export const savedOf = (user) => user.saved || {};
export function SaveButton({ id, label, className = '' }) {
  const { user, updateUser, today } = useStore();
  const toast = useToast();
  const on = !!savedOf(user)[id];
  const flip = (e) => {
    e.stopPropagation();
    updateUser((u) => { u.saved = { ...(u.saved || {}) }; if (on) delete u.saved[id]; else u.saved[id] = iso(today); });
    const was = savedOf(user)[id];
    if (on) toast('Removed from saved.', { action: { label: 'Undo', fn: () => updateUser((u) => { u.saved = { ...(u.saved || {}), [id]: was }; }) } });
    else toast('Saved. Find it in Cook, top right.');
  };
  return (
    <button className={'save-btn' + (on ? ' is-on' : '') + ' ' + className} onClick={flip} aria-pressed={on} aria-label={on ? 'Saved. Tap to remove' : 'Save this dinner'}>
      <Icon name="bookmark" size={18} fill={on ? 'currentColor' : 'none'} />{label && <span>{on ? 'Saved' : 'Save'}</span>}
    </button>
  );
}

// A dinner as a card: photo, name, time, save. Used by Discover and All dinners.
// v25: a dinner already cooked shows a small stamp with the times and the stars given, as in recipe apps.
function RecipeCard({ r, people }) {
  const nav = useNav();
  const { user } = useStore();
  const log = (cookOf(user).cooked || []).filter((c) => c.id === r.id);
  const rated = log.filter((c) => c.stars);
  const avg = rated.length ? Math.round(rated.reduce((a, c) => a + c.stars, 0) / rated.length) : 0;
  return (
    <div className="rc">
      <button className="rc-open" onClick={() => nav.push('recipe', { id: r.id, people })} aria-label={r.name + (log.length ? `, cooked ${log.length} times` : '')}>
        <span className="rc-imgwrap">
          {r.photo ? <img className="rc-img" src={r.photo} alt="" /> : <PhotoSlot small shot={`${r.name}, plated at home.`} ratio="1 / 1" className="rc-img" />}
          {log.length > 0 && <span className="rc-cooked" aria-hidden="true"><Icon name="check" size={12} stroke={2.4} />{log.length > 1 ? `Cooked ${log.length}×` : 'Cooked'}{avg > 0 && <span className="rc-stars">{'★'.repeat(avg)}</span>}</span>}
        </span>
        <span className="rc-t">{r.name}</span>
        <span className="rc-s">{r.family ? 'Family recipe' : timeText(r)}{r.by ? ` · ${r.by.handle}` : ''}</span>
      </button>
      <SaveButton id={r.id} className="rc-save" />
    </div>
  );
}

const dayIndex = (today) => Math.floor(today.getTime() / DAY);

// ---------- Tab root ----------
// v21: one scroll with a clear order. Tonight first, then the assistant and this week, then ideas to save.
// v22.2 (owner, 2026-12-09): two clean views instead of one long scroll, as in the recipe apps people like.
// Recipes: find and save. My week: tonight, the plan, the assistant. The view chosen last is kept for the session.
let cookView = null;
export const showCookWeek = () => { cookView = 'week'; window.dispatchEvent(new Event('cook-week')); };
export default function Cook() {
  const { user, today } = useStore();
  const nav = useNav();
  const plan = activePlan(user, today);
  const [view, setViewState] = useState(cookView || (plan ? 'week' : 'recipes'));
  const setView = (v) => { cookView = v; setViewState(v); };
  useEffect(() => { const f = () => setViewState('week'); window.addEventListener('cook-week', f); return () => window.removeEventListener('cook-week', f); }, []);
  const people = cookOf(user).prefs?.people || 4;
  const saved = Object.keys(savedOf(user)).map(byId).filter(Boolean);
  const prefs = { ...DEFAULT_PREFS, ...cookOf(user).prefs, maxTime: 999 };
  // The front page shows dishes that have their photo; new recipes join it once their photo arrives.
  const fitting = RECIPES.filter((r) => isDinner(r) && fits(r, prefs) && r.photo);
  const ofDay = (fitting.length ? fitting : RECIPES)[dayIndex(today) % (fitting.length || RECIPES.length)];
  const inWeek = new Set((plan?.days || []).map((d) => d.id));
  const ideas = fitting.filter((r) => r.id !== ofDay.id && !inWeek.has(r.id) && !savedOf(user)[r.id]);
  const start = (dayIndex(today) * 5) % Math.max(1, ideas.length);
  const pick = [...ideas.slice(start), ...ideas.slice(0, start)].slice(0, 6);
  return (
    <div className="cook">
      <header className="care-head pad row-between">
        <h1 className="display-l">Cook</h1>
        <button className="saved-btn" onClick={() => nav.push('recipes', { filter: 'saved' })} aria-label={`Saved recipes, ${saved.length}`}>
          <Icon name="bookmark" size={18} fill={saved.length ? 'currentColor' : 'none'} /><span>Saved</span>{saved.length > 0 && <span className="saved-n">{saved.length}</span>}
        </button>
      </header>
      <div className="pad"><div className="cook-tabs" role="tablist">
        {[['recipes', 'Recipes'], ['week', 'My week']].map(([k, l]) => <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'is-on' : ''} onClick={() => setView(k)}>{l}</button>)}
      </div></div>

      {view === 'week' ? (
        <>
          {tonight(user, today) && <section className="pad" aria-label="Tonight" style={{ margin: '18px 0' }}><div className="section-label"><span>Tonight</span></div><TonightCard r={tonight(user, today)} /></section>}
          {plan ? <WeekPlan plan={plan} people={people} /> : (
            <section className="pad cook-start">
              {hasArt('empty-week') && <div className="cook-start-art"><Art name="empty-week" size={88} className="art-float" /><p className="small">No week planned yet.</p></div>}
              <Button block onClick={() => nav.push('cook-setup')}>Plan my week</Button>
            </section>
          )}
          <div className="pad" style={{ marginTop: 22 }}><AssistantCard planned={!!plan} /></div>
        </>
      ) : (
        <section className="pad discover" aria-label="Recipes">
          <button className="search-fake" onClick={() => nav.push('recipes', { focus: true })}><Icon name="search" size={18} /><span>What would you like to cook?</span></button>
          <div className="quick-row" role="list" style={{ marginTop: 14 }}>
            {POPULAR.map(([k, l, art, sel]) => <button key={k} role="listitem" className="chip chip-ico" onClick={() => nav.push('recipes', { sel })}>{hasArt(art) && <Art name={art} size={22} />}{l}</button>)}
          </div>
          <div className="section-label" style={{ marginTop: 18 }}><span>Explore recipes by</span></div>
          <div className="explore-tiles">
            {DIMS.filter((d) => d.id !== 'time').map((d, i) => (
              <button key={d.id} className={'xt is-' + i} onClick={() => nav.push('recipes', { open: d.id })}>
                {hasArt(d.art) ? <Art name={d.art} size={34} /> : <span className="xt-dot" aria-hidden="true" />}<span>{d.label}</span>
              </button>
            ))}
          </div>
          <div className="dotd">
            <div className="dotd-k">Dinner of the day</div>
            <button className="dotd-open" onClick={() => nav.push('recipe', { id: ofDay.id, people })}>
              <span className="dotd-t">{ofDay.name}</span>
              <span className="dotd-s">{timeText(ofDay)} · {ofDay.blurb}</span>
              {ofDay.photo ? <img className="dotd-img dotd-photo" src={ofDay.photo} alt="" /> : <PhotoSlot shot={`${ofDay.name}, plated at home.`} ratio="16 / 10" className="dotd-img" />}
            </button>
            <SaveButton id={ofDay.id} label className="dotd-save" />
          </div>
          <div className="section-head" style={{ padding: 0, marginTop: 24 }}><h2 className="h2">Ideas for you</h2><button className="link" onClick={() => nav.push('recipes')}>See all</button></div>
          <div className="rc-grid">{pick.map((r) => <RecipeCard key={r.id} r={r} people={people} />)}</div>
          <button className="cook-browse is-next" style={{ marginTop: 22 }} onClick={() => nav.push('family')}><span className="cb-l"><Art name="family-recipes" size={32} />Family recipes{familyList().length ? ` · ${familyList().length}` : ''}</span><Icon name="chevron" size={16} /></button>
        </section>
      )}
    </div>
  );
}

// Recipes (v22): search, "Explore by" filters that combine (as in good recipe apps), and a two-column grid.
export function Recipes({ params = {} }) {
  const { user } = useStore();
  const people = cookOf(user).prefs?.people || 4;
  const [saved, setSaved] = useState(params.filter === 'saved');
  const [sel, setSel] = useState(() => params.sel || LEGACY[params.filter] || {});
  const [open, setOpen] = useState(params.open || null);
  const [q, setQ] = useState('');
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const n = selCount(sel);
  const list = [...RECIPES, ...(saved || words.length ? familyList() : [])]
    .filter((r) => !saved || !!savedOf(user)[r.id])
    .filter((r) => !n || matchSel(r, sel))
    .filter((r) => !words.length || words.every((w) => [r.name, ...r.ing.map((x) => x[2])].join(' ').toLowerCase().includes(w)))
    .sort((a, b) => (sel.time?.length ? (a.time || 99) - (b.time || 99) : 0));
  const chip = (d) => { const k = sel[d.id] || []; return k.length === 1 ? optLabel(d.id, k[0]) : k.length ? `${d.label} · ${k.length}` : d.label; };
  return (
    <>
      <TopBar title={saved ? 'Saved' : 'Recipes'} />
      <section className="pad cook-all" aria-label="Recipes">
        <label className="search-box"><Icon name="search" size={18} />
          <input autoFocus={!!params.focus} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chicken, pasta, tacos…" aria-label="Search recipes" />
        </label>
        <div className="quick-row" style={{ marginTop: 12 }}>
          <Chip active={saved} onClick={() => setSaved(!saved)}><Icon name="bookmark" size={14} fill={saved ? 'currentColor' : 'none'} /> Saved</Chip>
          {DIMS.map((d) => <button key={d.id} className={'chip dd-chip' + (sel[d.id]?.length ? ' is-active' : '')} onClick={() => setOpen(d.id)} aria-haspopup="dialog">{chip(d)}<Icon name="chevron" size={12} /></button>)}
        </div>
        <div className="row-between" style={{ margin: '12px 0 4px' }}>
          <p className="small muted" style={{ margin: 0 }}>{list.length} {list.length === 1 ? 'recipe' : 'recipes'}</p>
          {(n > 0 || saved) && <button className="link small" onClick={() => { setSel({}); setSaved(false); }}>Clear filters</button>}
        </div>
        {list.length ? <div className="rc-grid">{list.map((r) => <RecipeCard key={r.id} r={r} people={people} />)}</div>
          : <p className="body">{saved && !n && !words.length ? 'Nothing saved yet. Tap the bookmark on any recipe you like.' : 'Nothing matches. Try fewer filters or one word, like chicken.'}</p>}
      </section>
      <FilterSheet dim={open} sel={sel} onClose={() => setOpen(null)} onApply={(keys) => { setSel((s) => ({ ...s, [open]: keys })); setOpen(null); }} />
    </>
  );
}

// One way in, as a list: search, tick several, see what's selected, then apply.
function FilterSheet({ dim, sel, onClose, onApply }) {
  const d = DIM[dim];
  const [keys, setKeys] = useState([]);
  const [q, setQ] = useState('');
  const [was, setWas] = useState(null);
  if (dim !== was) { setWas(dim); setKeys(sel[dim] || []); setQ(''); }
  const flip = (k) => setKeys((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
  const opts = d ? d.options.filter(([, l]) => l.toLowerCase().includes(q.toLowerCase())) : [];
  return (
    <Sheet open={!!d} onClose={onClose} title={d ? `Filter by ${d.label.toLowerCase()}` : ''}>
      {d && (
        <>
          {d.options.length > 6 && <label className="search-box"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label={`Search ${d.label}`} /></label>}
          {keys.length > 0 && <div className="row-between" style={{ marginTop: 10 }}><span className="small">Selected ({keys.length})</span><button className="link small" onClick={() => setKeys([])}>Clear all</button></div>}
          <div className="fs-list">
            {opts.map(([k, l, art]) => (
              <label key={k} className={'fs-row check' + (keys.includes(k) ? ' is-on' : '')}>
                {hasArt(art) ? <Art name={art} size={26} /> : <span className="fs-ph" aria-hidden="true" />}
                <span className="grow">{l}</span>
                <input type="checkbox" checked={keys.includes(k)} onChange={() => flip(k)} />
                <span className="box">{keys.includes(k) && <Icon name="check" size={14} stroke={2} />}</span>
              </label>
            ))}
          </div>
          <div className="row" style={{ gap: 10, marginTop: 14 }}>
            <Button variant="ghost" className="grow" onClick={() => setKeys([])}>Clear</Button>
            <Button className="grow" onClick={() => onApply(keys)}>Apply</Button>
          </div>
        </>
      )}
    </Sheet>
  );
}

function RecipeRow({ r, onOpen, right, cost }) {
  return (
    <button className="cook-row" onClick={onOpen}>
      <span className={'cook-dot is-' + r.diet} aria-hidden="true" />
      <span className="grow">
        <span className="cook-row-t">{r.name}</span>
        <span className="cook-row-s">{r.family ? `Family recipe${r.time ? ` · ${r.time} min` : ''}` : timeText(r)}{cost && COST[r.id] != null ? ` · about ${money(COST[r.id])} a serving` : ''}</span>
      </span>
      {right || <Icon name="chevron" size={16} />}
    </button>
  );
}

// v30 (owner, 2026-12-16): estimated cost per serving, like the meal-plan apps the owner studied. National average
// retail prices (BLS, USDA ERS), priced by the amount each recipe uses. An estimate, never a store price.
export const money = (v) => '$' + v.toFixed(2);
function PriceSheet({ open, onClose }) {
  return (
    <Sheet open={open} onClose={onClose} title="How we price">
      <div className="price-how">
        <p>These are estimates, not store prices. Your store and where you live will change them.</p>
        <p>Prices are US national averages: BLS average retail prices (November 2026) for meat, eggs, dairy, flour, rice, pasta, bread, sugar and some fruits and vegetables, and USDA averages for the other fruits and vegetables (2023).</p>
        <p>We price the amount each recipe uses, per serving, not the whole package you buy.</p>
        <p>Pantry staples you probably have, like spices, oil, vinegar, sauces, broth, baking basics, honey and syrups, aren’t counted.</p>
        <p>When an item has no national price, we use the closest one in the same food group, like cheddar for other cheeses or chicken breast for thighs.</p>
        <p>Fish, shellfish, nuts, chocolate and tofu have no national average price, so dishes where they matter show no cost.</p>
      </div>
    </Sheet>
  );
}
export function CostLine({ id, people }) {
  const [how, setHow] = useState(false);
  const c = COST[id];
  if (c == null) return null;
  return (
    <>
      <button className="cost-line small" onClick={() => setHow(true)}>
        About <strong>{money(c)}</strong> a serving · {money(c * people)} for {people} <span className="cost-est">Estimate <Icon name="info" size={13} /></span>
      </button>
      <PriceSheet open={how} onClose={() => setHow(false)} />
    </>
  );
}
function WeekCost({ plan, people }) {
  const [how, setHow] = useState(false);
  const ids = plan.days.flatMap((d) => [d.id, ...(d.more || []).map((m) => m.id)]).filter(Boolean);
  const priced = ids.filter((id) => COST[id] != null);
  if (!priced.length) return null;
  const total = priced.reduce((a, id) => a + COST[id] * people, 0);
  const avg = total / (priced.length * people);
  const missing = ids.length - priced.length;
  return (
    <div className="week-cost">
      <div className="row-between">
        <div><div className="wc-k">Weekly average</div><div className="wc-v">{money(avg)} <span>a serving</span></div></div>
        <div className="wc-tot"><strong>{money(total)}</strong><span>{priced.length} {priced.length === 1 ? 'dish' : 'dishes'} · {people} {people === 1 ? 'person' : 'people'}</span></div>
      </div>
      <p className="small wc-note">Estimate from national average prices. Pantry staples not counted.{missing > 0 ? ` ${missing} ${missing === 1 ? 'dish has' : 'dishes have'} no price yet (fish and shellfish have no national price).` : ''}</p>
      <button className="link small" onClick={() => setHow(true)}>How we price</button>
      <PriceSheet open={how} onClose={() => setHow(false)} />
    </div>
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
      <WeekCost plan={plan} people={people} />
      <div className="cook-rows">
        {plan.days.map((d, i) => {
          const r = byId(d.id); const date = fromIso(d.date);
          const isToday = d.date === iso(today);
          return (
            <div key={d.date} className={'cook-night' + (isToday ? ' is-today' : '')}>
              <div className="cook-day"><span>{isToday ? 'Tonight' : DOW[date.getUTCDay()]}</span><small>{date.getUTCDate()}</small></div>
              {r ? <RecipeRow r={r} cost onOpen={() => nav.push('recipe', { id: r.id, people })} right={<span />} /> : <button className="cook-row is-empty grow" onClick={() => setSwapIdx(i)}>Open night. Pick a dinner</button>}
              {r && cookedOn(user, d.date, r.id)
                ? <span className="cook-done" aria-label="Cooked"><Icon name="check" size={18} /></span>
                : <button className="cook-swap" aria-label={`Swap ${DOW_LONG[date.getUTCDay()]}’s dinner`} onClick={() => setSwapIdx(i)}><Icon name="shuffle" size={18} /></button>}
              {(d.more || []).map((m, j) => { const mr = byId(m.id); return mr && (
                <div key={m.meal + m.id} className="cook-more">
                  <button className="cook-more-open" onClick={() => nav.push('recipe', { id: mr.id, people })}><span className="cook-more-k">{mealLabel(m.meal)}</span>{mr.name}</button>
                  <button className="shop-x" aria-label={`Remove ${mr.name} from ${DOW_LONG[date.getUTCDay()]}`} onClick={() => updateUser((u) => { u.cook.plan.days[i].more.splice(j, 1); })}><Icon name="close" size={14} /></button>
                </div>
              ); })}
            </div>
          );
        })}
      </div>
      <Sheet open={swapIdx !== null} onClose={() => setSwapIdx(null)} title="Change this dinner">
        {/* v20: pick the exact dinner. Only the ones that fit the plan's choices and aren't already in the week. */}
        {swapIdx !== null && (() => {
          const inWeek = new Set(plan.days.map((d) => d.id));
          const opts = RECIPES.filter((r) => isDinner(r) && fits(r, prefs) && !inWeek.has(r.id)).sort((a, b) => a.time - b.time);
          return (
            <>
              {opts.length > 1 && <Button block variant="ghost" icon="shuffle" onClick={() => swap(swapIdx)}>Surprise me</Button>}
              <div className="section-label" style={{ marginTop: opts.length > 1 ? 18 : 0 }}><span>Dinners that fit · {opts.length}</span></div>
              {opts.length ? <div className="cook-rows">{opts.map((r) => <RecipeRow key={r.id} r={r} cost onOpen={() => useFamily(swapIdx, r.id)} right={<span />} />)}</div>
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
        <Button block onClick={() => nav.switchTab('groceries')}>Shopping list · {toBuy} to buy</Button>
        <div className="row" style={{ gap: 8 }}>
          <Button small variant="ghost" className="grow" onClick={() => nav.push('prep')}>Prep ahead</Button>
          <Button small variant="ghost" className="grow" onClick={() => nav.push('cook-setup')}>Change plan</Button>
        </div>
        {/* v21: some weeks are worth repeating. Saved with its dinners; the dates are picked when it's used again. */}
        <Button small block variant="text" icon="save" onClick={() => {
          const ids = plan.days.map((d) => d.id).filter(Boolean);
          if (!ids.length) { toast('Add a dinner first.'); return; }
          updateUser((u) => { u.cook.weeks = [{ id: 'w' + Date.now(), name: `Week of ${fmtShort(fromIso(plan.days[0].date))}`, ids }, ...(u.cook.weeks || [])].slice(0, 6); });
          toast('Week saved. Repeat it from Plan by hand.');
        }}>Save this week</Button>
        {/* Two taps, so a plan isn't lost by accident. The shopping list goes with it; your own items stay. */}
        <ConfirmTap onConfirm={() => { updateUser((u) => { delete u.cook.plan; u.cook.have = {}; u.cook.removed = {}; }); toast('Plan deleted.'); }}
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
    u.cook.have = {}; u.cook.removed = {};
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
            <span className="grow"><span className="tonight-t">{r.name}</span><span className="small">{r.time ? `${timeText(r)} · ` : ''}{people} {people === 1 ? 'person' : 'people'}</span></span>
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
    <div className="rhythm" aria-label={`${r.count} cooked this week`}>
      {/* v21: 3D plates (empty = still to cook, served = cooked) once the art is in src/assets/3d; dots until then. */}
      {hasArt('plate-served') && hasArt('plate-empty') ? (
        <div className="rhythm-plates" aria-hidden="true">
          {Array.from({ length: Math.max(r.goal, r.count) }, (_, i) => <Art key={i} name={i < r.count ? 'plate-served' : 'plate-empty'} size={34} className={i < r.count ? 'on' : ''} />)}
        </div>
      ) : (
        <div className="rhythm-dots" aria-hidden="true">
          {Array.from({ length: Math.max(r.goal, r.count) }, (_, i) => <span key={i} className={i < r.count ? 'on' : ''} />)}
        </div>
      )}
      <div className="grow">
        <div className="rhythm-t">{r.met ? `This week counts · ${r.count} cooked` : 'One meal at home counts the week'}</div>
        <div className="rhythm-s">{r.streak >= 1 ? `${r.streak} ${r.streak === 1 ? 'week' : 'weeks'} in a row` : 'Cook one meal to start your rhythm'}</div>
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
  // v22: equipment. Slow cooker dinners only come up for people who have one.
  const [gear, setGear] = useState(prev.gear || ['slow-cooker']);
  // A saved limit that isn't one of the suggestions is a custom one (an old “Any” becomes 60 min, which every dinner fits).
  const startCustom = !TIMES.some(([v]) => v === prev.maxTime);
  const [custom, setCustom] = useState(startCustom);
  const savedCustom = prev.maxTime >= 999 ? 60 : prev.maxTime;
  const [customMin, setCustomMin] = useState(startCustom ? savedCustom : 60);
  const [maxTime, setMaxTime] = useState(startCustom ? savedCustom : prev.maxTime);
  const days = next7(today);
  const prevDays = activePlan(user, today)?.days.map((d) => d.date);
  const [picked, setPicked] = useState(() => new Set(prevDays || days.filter((d) => d.getUTCDay() >= 1 && d.getUTCDay() <= 5).map(iso)));
  const [maxCost, setMaxCost] = useState(prev.maxCost || 0);
  const prefs = { people, diet, avoid, maxTime, gear, maxCost };
  const pool = RECIPES.filter((r) => isDinner(r) && fits(r, prefs)).length;
  const toggleDay = (k) => setPicked((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const toggleAvoid = (a) => setAvoid((s) => (s.includes(a) ? s.filter((x) => x !== a) : [...s, a]));
  const dates = days.map(iso).filter((k) => picked.has(k));
  const weeks = cookOf(user).weeks || [];
  const [useWeek, setUseWeek] = useState(null);
  const make = () => {
    const seed = Date.now();
    const tpl = weeks.find((w) => w.id === useWeek);
    const ids = tpl ? dates.map((_, i) => tpl.ids[i % tpl.ids.length]).filter((id) => byId(id)) : pickDinners(prefs, dates.length, seed);
    updateUser((u) => {
      u.cook = u.cook || {};
      u.cook.prefs = prefs;
      u.cook.plan = { seed, createdAt: iso(today), days: dates.map((date, i) => ({ date, id: ids[i] })) };
      u.cook.have = {}; u.cook.removed = {};
    });
    const n = ids.filter(Boolean).length, open = dates.length - n;
    showCookWeek();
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
        {weeks.length > 0 && (
          <>
            <div className="g-q">Repeat a saved week?</div>
            <div className="g-types">
              <Chip active={!useWeek} onClick={() => setUseWeek(null)}>New dinners</Chip>
              {weeks.map((w) => <Chip key={w.id} active={useWeek === w.id} onClick={() => setUseWeek(w.id)}>{w.name}</Chip>)}
            </div>
          </>
        )}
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
        <div className="g-q">In your kitchen</div>
        <div className="g-types">
          {[['slow-cooker', 'Slow cooker'], ['air-fryer', 'Air fryer']].map(([k, l]) => <Chip key={k} active={gear.includes(k)} onClick={() => setGear((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))}>{l}</Chip>)}
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>Air fryer recipes also have oven steps.</p>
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
        <div className="g-q">Budget per serving</div>
        <div className="g-types">
          {[[0, 'Any'], [2, 'Up to $2'], [3, 'Up to $3'], [4, 'Up to $4']].map(([v, l]) => <Chip key={v} active={maxCost === v} onClick={() => setMaxCost(v)}>{l}</Chip>)}
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>{maxCost ? 'Estimated from national average prices. Dishes without a price, like fish, are left out.' : 'Estimated from national average prices, not your store.'}</p>
        {!useWeek && pool < dates.length && <p className="small" style={{ marginTop: 18 }}>Only {pool} {pool === 1 ? 'dinner fits' : 'dinners fit'}. The other {dates.length - pool} {dates.length - pool === 1 ? 'night stays' : 'nights stay'} open for a family recipe, or loosen a filter.</p>}
        <Button block style={{ marginTop: 10 }} disabled={!dates.length || (!pool && !useWeek)} onClick={make}>{!dates.length ? 'Pick at least one night' : useWeek ? `Repeat it on ${dates.length} ${dates.length === 1 ? 'night' : 'nights'}` : pool < dates.length ? `Plan ${pool} of ${dates.length} nights` : `Plan ${dates.length} ${dates.length === 1 ? 'dinner' : 'dinners'}`}</Button>
      </div>
    </>
  );
}

// ---------- Recipe ----------
// “Cooked it”: one tap logs tonight's dinner. It feeds the weekly rhythm; a tap again undoes it.
export function CookedButton({ r }) {
  const { user, updateUser, today } = useStore();
  const toast = useToast();
  const [rate, setRate] = useState(false);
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
    // The week and its milestones get a celebration; the rating opens once it closes.
    if (count === goal) { window.addEventListener('celebrations-done', () => setRate(true), { once: true }); return; }
    // v25: like a cooking journal, a quick rating and a note right after cooking (both optional).
    setRate(true);
  };
  return (
    <>
      {done
        ? <Button block variant="ghost" icon="check" onClick={toggle}>Cooked today</Button>
        : <Button block onClick={toggle}>Cooked it</Button>}
      <RateSheet open={rate} onClose={() => setRate(false)} r={r} date={day} />
    </>
  );
}

// Words in a step that name an ingredient get the ingredient color, so the eye finds them while cooking (v21).
const NOT_INGREDIENT = new Set(['boneless', 'skinless', 'fresh', 'large', 'small', 'medium', 'dried', 'ground', 'low', 'sodium', 'grated', 'plain', 'whole', 'baby', 'red', 'green', 'yellow', 'white', 'black', 'sweet', 'long', 'grain', 'extra', 'virgin', 'cup', 'can', 'jar', 'and', 'or', 'with', 'the', 'inch', 'oz', 'lb', 'neutral', 'italian', 'florets', 'leaves', 'shredded', 'frozen', 'canned', 'light', 'dark', 'mixed', 'all', 'purpose', 'cold', 'warm', 'half', 'slices', 'sheet', 'sheets', 'top', 'short', 'mix', 'chunks', 'sticks', 'crisp', 'tenders', 'rolls', 'chops', 'bone', 'mini', 'flaky', 'heavy']);
function ingredientWords(r) {
  const w = new Set();
  for (const x of r.ing) for (const word of x[2].toLowerCase().replace(/\(.*?\)/g, ' ').replace(/,.*$/, '').split(/[^a-z]+/)) if (word.length > 2 && !NOT_INGREDIENT.has(word)) w.add(itemKey(word));
  return w;
}
function StepText({ text, words }) {
  const parts = text.split(/(\b[A-Za-z]+\b)/);
  return parts.map((p, i) => (/^[A-Za-z]+$/.test(p) && words.has(itemKey(p.toLowerCase())) ? <span key={i} className="ing-hl">{p}</span> : p));
}
// The source of a recipe made by a creator: their name, and their video on their own social account (owner,
// 2026-12-09: videos open the social network, they are not played inside the app).
function Byline({ r }) {
  if (!r.by) return null;
  return (
    <div className="byline">
      <span className="by-av" aria-hidden="true">{r.by.handle.replace('@', '')[0].toUpperCase()}</span>
      <span className="grow">Recipe by <strong>{r.by.handle}</strong></span>
      {r.by.video && <a className="link by-vid" href={r.by.video} target="_blank" rel="noopener noreferrer">Watch the video <Icon name="external" size={13} /></a>}
    </div>
  );
}

export function Recipe({ params }) {
  const r = byId(params.id);
  const [people, setPeople] = useState(params.people || r?.servings || 4);
  const [way, setWay] = useState(0);
  const [cooking, setCooking] = useState(false);
  const [adding, setAdding] = useState(false);
  if (r?.family) return <FamilyView r={r} spines={SPINE} Cooked={CookedButton} />;
  if (!r) return <><TopBar title="Recipe" /><p className="pad">This recipe is no longer in the app.</p></>;
  const scale = people / r.servings;
  const boards = BOARD_ORDER.filter((b) => r.prep[b]?.length);
  const words = ingredientWords(r);
  // v28 (owner): prep is no longer a block of its own. It opens the steps, in a safe order (vegetables, then cheese
  // and bread, raw meat and fish last), each step tagged with the board it is done on.
  const steps = [...boards.flatMap((b) => r.prep[b].map((text) => ({ board: b, text }))), ...(r.ways?.[way]?.steps || r.steps).map((text) => ({ text }))];
  const stepView = (st, tag = true) => <>{st.board && tag && <img className="step-board" src={SPINE[st.board]} alt={`${BOARDS[st.board].name} board`} width="1215" height="96" decoding="async" />}<StepText text={st.text} words={words} /></>;
  return (
    <>
      <TopBar title="Recipe" right={<SaveButton id={r.id} />} />
      <article className="pad recipe has-dock">
        {r.photo ? <HeroPhoto src={r.photo} alt={r.name} /> : <PhotoSlot shot={`${r.name}, plated at home, with the board it was prepped on.`} ratio="4 / 3" />}
        <div className="eyebrow" style={{ marginTop: 16 }}>{(r.meal || ['dinner']).map(mealLabel).join(' · ')} · {timeText(r)}</div>
        <h1 className="display-m" style={{ marginTop: 6 }}>{r.name}</h1>
        <Byline r={r} />
        {r.needs === 'slow-cooker' && <p className="small recipe-needs"><Icon name="info" size={14} /> Needs a slow cooker. Start it {r.slow === '8 h' ? 'in the morning' : 'around midday'}.</p>}
        {r.contains.length > 0 && <p className="small" style={{ marginTop: 8 }}>Contains {r.contains.map((c) => CONTAINS_LABEL[c]).join(', ')}.</p>}

        <div className="row-between" style={{ marginTop: 18 }}>
          <span className="g-q" style={{ margin: 0 }}>Serves</span>
          <div className="stepper" role="group" aria-label="Servings">
            <button onClick={() => setPeople(Math.max(1, people - 1))} aria-label="Fewer servings"><Icon name="minus" size={18} /></button>
            <span aria-live="polite">{people}</span>
            <button onClick={() => setPeople(Math.min(12, people + 1))} aria-label="More servings"><Icon name="plus" size={18} /></button>
          </div>
        </div>
        <CostLine id={r.id} people={people} />

        {/* v28 (owner): Cook step by step sits at the top, with the way to cook it when there are two. */}
        <div className="cook-top">
          {r.ways?.length > 1 && <div className="seg-mini" role="group" aria-label="How to cook it">
            {r.ways.map((w, i) => <button key={w.label} aria-pressed={way === i} className={way === i ? 'is-on' : ''} onClick={() => setWay(i)}>{w.label}</button>)}
          </div>}
          <button className="cook-steps-btn" onClick={() => setCooking(true)}>{hasArt('cook-steps') ? <Art name="cook-steps" size={28} className="art-steam" /> : <Icon name="play" size={16} />} Cook step by step</button>
        </div>

        <section className="recipe-sec">
          <div className="row-between"><h2 className="h2">Ingredients</h2><button className="link" onClick={() => setAdding(true)}><Icon name="plus" size={14} /> Add to Groceries</button></div>
          {boards.length > 0 && <div className="boards-line" aria-label={`Boards: ${boards.map((b) => BOARDS[b].name).join(', ')}`}>
            <span className="small muted">Boards</span>{boards.map((b) => <img key={b} className="board-mini" src={SPINE[b]} alt={`${BOARDS[b].name} board`} width="1215" height="96" decoding="async" />)}
          </div>}
          {/* v22: ingredients in groups when the recipe has them ("For the sauce"), as cooks write them. */}
          {[...new Set(r.ing.map((x) => x[5] || ''))].map((grp) => (
            <div key={grp || 'main'}>
              {grp && <h3 className="ing-group">{grp}</h3>}
              <ul className="ing-list is-rich">{r.ing.filter((x) => (x[5] || '') === grp).map((x) => {
                const n = Math.round(x[0] * scale * 100) / 100;
                const qty = [qtyText(n), unitText(n, x[1])].filter(Boolean).join(' ');
                return <li key={x[2]}><span className="ing-dot" aria-hidden="true" />{qty && <strong>{qty} </strong>}{x[2]}{x[4] ? <span className="muted">, {x[4]}</span> : null}</li>;
              })}</ul>
            </div>
          ))}
        </section>

        <section className="recipe-sec">
          <h2 className="h2">Steps{r.ways?.length > 1 && <span className="small muted"> · {r.ways[way].label}</span>}</h2>
          <ol className="step-list">{steps.map((st, i) => <li key={i}>{stepView(st, st.board !== steps[i - 1]?.board)}</li>)}</ol>
        </section>

        <NutritionCard id={r.id} />
        <CookedLog r={r} />

        {r.safe && <section className="recipe-sec recipe-safe"><p className="small"><Icon name="info" size={14} /> {SAFE[r.safe]}</p></section>}
        <OffTabLink kind="gathering" style={{ marginTop: 22 }} title="Making this for friends?" sub="Plan it as a gathering and share who brings what" />
      </article>
      <div className="recipe-dock"><div className="grow"><CookedButton r={r} /></div><AddToWeek r={r} /></div>
      <CookMode open={cooking} onClose={() => setCooking(false)} r={r} steps={steps} renderStep={(st) => stepView(st)} />
      <AddIngredientsSheet open={adding} onClose={() => setAdding(false)} r={r} lines={r.ing.map((x) => { const n = Math.round(x[0] * scale * 100) / 100; return [qtyText(n), unitText(n, x[1]), x[2]].filter(Boolean).join(' '); })} />
    </>
  );
}

// Put a recipe on a day of this week, from the recipe itself (v22: as breakfast, lunch, dinner, snack or dessert).
// Dinner is the night's dinner (one per night); the other meals are added to that day and go to the same list.
function AddToWeek({ r }) {
  const { user, updateUser, today } = useStore();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [meal, setMeal] = useState((r.meal || ['dinner'])[0]);
  const days = next7(today);
  const plan = activePlan(user, today);
  const onNight = (k) => plan?.days.find((d) => d.date === k);
  const put = (k) => {
    updateUser((u) => {
      u.cook = u.cook || {};
      let p = activePlan(u, today);
      if (!p) { p = u.cook.plan = { seed: Date.now(), createdAt: iso(today), days: [] }; u.cook.have = {}; u.cook.removed = {}; }
      let d = p.days.find((x) => x.date === k);
      if (!d) { d = { date: k, id: null }; p.days.push(d); p.days.sort((a, b) => (a.date < b.date ? -1 : 1)); }
      if (meal === 'dinner') d.id = r.id;
      else d.more = [...(d.more || []).filter((m) => !(m.meal === meal && m.id === r.id)), { meal, id: r.id }];
    });
    setOpen(false);
    toast(`${mealLabel(meal)} on ${DOW_LONG[fromIso(k).getUTCDay()]}. Your shopping list is updated.`);
  };
  return (
    <>
      <Button variant="ghost" icon="calendar" onClick={() => setOpen(true)}>Add to week</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Add to your week">
        <div className="g-q" style={{ marginTop: 0 }}>As</div>
        <div className="g-types">{MEALS.map(([k, l]) => <Chip key={k} active={meal === k} onClick={() => setMeal(k)}>{l}</Chip>)}</div>
        <div className="g-q">Which day?</div>
        <div className="cook-rows">
          {days.map((d) => { const k = iso(d); const cur = onNight(k); const cr = cur?.id && byId(cur.id); const others = (cur?.more || []).length; return (
            <button key={k} className="cook-row" onClick={() => put(k)}>
              <span className="cook-day"><span>{k === iso(today) ? 'Today' : DOW[d.getUTCDay()]}</span><small>{d.getUTCDate()}</small></span>
              <span className="grow"><span className="cook-row-s">{meal === 'dinner'
                ? (cr ? (cr.id === r.id ? 'Already this dinner' : `Replaces ${cr.name}`) : 'Open night')
                : `${cr ? 'Dinner: ' + cr.name : 'No dinner yet'}${others ? ` · ${others} more` : ''}`}</span></span>
            </button>
          ); })}
        </div>
      </Sheet>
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
  const ids = plan.days.flatMap((d) => [d.id, ...(d.more || []).map((m) => m.id)]).filter(Boolean);
  for (const id of ids) {
    const r = byId(id); if (!r) continue;
    if (r.family) { family.push(r); continue; }
    // Recipes for 4 scale to the household; a batch (a loaf, 16 bars) is bought as written.
    const scale = r.servings === 4 ? people / 4 : 1;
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

export function Shopping({ root }) {
  const { user, updateUser, today } = useStore();
  const [sort, setSort] = useState('aisle');
  const toast = useToast();
  const nav = useNav();
  const plan = activePlan(user, today);
  const people = cookOf(user).prefs?.people || 4;
  const have = cookOf(user).have || {};
  const extra = cookOf(user).extra || [];
  const [text, setText] = useState('');
  const items = useMemo(() => (plan ? shoppingItems(plan, people) : []), [plan, people]);
  const head = (right) => (root
    ? <header className="care-head pad row-between"><h1 className="display-l">Groceries</h1>{right}</header>
    : <TopBar title="Shopping list" right={right} />);
  if (!plan) return (
    <>
      {head(null)}
      <div className="pad empty-state">
        <Art name={hasArt('empty-groceries') ? 'empty-groceries' : 'cook'} size={88} className="art-float" />
        <p className="body">Plan your week and the list builds itself, by aisle.</p>
        <Button block onClick={() => nav.switchTab('cook', { name: 'cook-setup' })}>Plan my week</Button>
      </div>
    </>
  );
  const toggle = (k) => updateUser((u) => { u.cook.have = u.cook.have || {}; u.cook.have[k] = !u.cook.have[k]; });
  // v21: take an item off this week's list (already have plenty, or skipping it). It can be put back.
  const removed = cookOf(user).removed || {};
  const remove = (k) => {
    updateUser((u) => { u.cook.removed = { ...(u.cook.removed || {}), [k]: true }; });
    toast('Removed from the list.', { action: { label: 'Undo', fn: () => updateUser((u) => { const r = { ...(u.cook.removed || {}) }; delete r[k]; u.cook.removed = r; }) } });
  };
  // v22: many at once. Tick what you already have or bought, then take all of it off the list in one tap.
  const removeMany = (keys) => {
    if (!keys.length) return;
    updateUser((u) => { u.cook.removed = { ...(u.cook.removed || {}), ...Object.fromEntries(keys.map((k) => [k, true])) }; });
    toast(`${keys.length} removed from the list.`, { action: { label: 'Undo', fn: () => updateUser((u) => { const r = { ...(u.cook.removed || {}) }; for (const k of keys) delete r[k]; u.cook.removed = r; }) } });
  };
  const restoreAll = () => updateUser((u) => { u.cook.removed = {}; });
  // Several at once: one per line or separated by commas, as when pasting a list.
  const addExtra = () => {
    const ts = text.split(/\n|,/).map((t) => t.trim()).filter(Boolean).slice(0, 30);
    if (!ts.length) return;
    updateUser((u) => { u.cook.extra = [...(u.cook.extra || []), ...ts.map((t, i) => ({ id: 'x' + Date.now() + i, text: t.slice(0, 60) }))]; });
    setText('');
    if (ts.length > 1) toast(`${ts.length} items added.`);
  };
  const removeExtra = (id) => updateUser((u) => { u.cook.extra = (u.cook.extra || []).filter((x) => x.id !== id); });
  const shown = items.filter((i) => !removed[i.key]);
  const nRemoved = items.length - shown.length;
  const buy = shown.filter((i) => !i.staple);
  const staples = shown.filter((i) => i.staple);
  const left = buy.filter((i) => !have[i.key]);
  const ticked = shown.filter((i) => have[i.key]).map((i) => i.key);
  const share = async () => {
    const lines = AISLES.flatMap(([a, label]) => { const xs = left.filter((i) => i.aisle === a); return xs.length ? [label.toUpperCase(), ...xs.map((i) => '- ' + itemLine(i)), ''] : []; });
    const body = ['Shopping list', '', ...lines, ...extra.map((x) => '- ' + x.text)].join('\n');
    try { if (navigator.share) await navigator.share({ title: 'Shopping list', text: body }); else { await navigator.clipboard.writeText(body); toast('List copied.'); } } catch (e) { /* closed */ }
  };
  return (
    <>
      {head(<button className="link" onClick={share}>Share</button>)}
      <div className="pad shop">
        <div className="row-between">
          <p className="small" style={{ margin: 0 }}>{left.length} to buy</p>
          <div className="seg-mini" role="group" aria-label="Sort by">
            {[['aisle', 'By aisle'], ['recipe', 'By dinner']].map(([k, l]) => <button key={k} aria-pressed={sort === k} className={sort === k ? 'is-on' : ''} onClick={() => setSort(k)}>{l}</button>)}
          </div>
        </div>
        {ticked.length > 0 && (
          <div className="shop-bulk" role="region" aria-label="Checked items">
            <span className="grow">{ticked.length} checked</span>
            <button className="link" onClick={() => updateUser((u) => { u.cook.have = { ...(u.cook.have || {}) }; for (const k of ticked) delete u.cook.have[k]; })}>Uncheck</button>
            <Button small onClick={() => removeMany(ticked)}>Remove {ticked.length === 1 ? 'it' : `all ${ticked.length}`}</Button>
          </div>
        )}
        {items.missing?.map((r) => (
          <div key={r.id} className="shop-missing" role="note">
            <Icon name="info" size={16} />
            <span className="grow"><strong>{r.name}</strong> has no ingredients saved, so nothing for it is on this list.</span>
            <button className="link" onClick={() => nav.push('family-edit', { id: r.id })}>Add them</button>
          </div>
        ))}
        {sort === 'recipe' ? [...new Set(buy.flatMap((i) => i.for))].map((name) => {
          const xs = buy.filter((i) => i.for[0] === name);
          if (!xs.length) return null;
          return (
            <section key={name} className="shop-sec">
              <h2 className="label">{name}</h2>
              {xs.map((i) => <ShopRow key={i.key} i={i} done={!!have[i.key]} onToggle={() => toggle(i.key)} onRemove={() => remove(i.key)} />)}
            </section>
          );
        }) : AISLES.map(([a, label]) => {
          const xs = buy.filter((i) => i.aisle === a);
          if (!xs.length) return null;
          return (
            <section key={a} className="shop-sec">
              <h2 className="label">{label}</h2>
              {xs.map((i) => <ShopRow key={i.key} i={i} done={!!have[i.key]} onToggle={() => toggle(i.key)} onRemove={() => remove(i.key)} />)}
            </section>
          );
        })}
        <section className="shop-sec">
          <h2 className="label">Check you have</h2>
          {staples.map((i) => <ShopRow key={i.key} i={i} done={!!have[i.key]} onToggle={() => toggle(i.key)} onRemove={() => remove(i.key)} />)}
        </section>
        {shown.length > 0 && <ConfirmTap onConfirm={() => removeMany(shown.map((i) => i.key))}
          render={(armed, tap) => <Button small block variant="text" onClick={tap}>{armed ? `Tap again to remove all ${shown.length}` : 'Remove everything from the list'}</Button>} />}
        {nRemoved > 0 && <p className="small muted shop-removed">{nRemoved} removed from this list. <button className="link" onClick={restoreAll}>Put them back</button></p>}
        <section className="shop-sec">
          <h2 className="label">Your own items</h2>
          {extra.map((x) => (
            <div key={x.id} className="shop-row"><span className="grow">{x.text}</span><button className="link" onClick={() => removeExtra(x.id)}>Remove</button></div>
          ))}
          <div className="row" style={{ gap: 8, marginTop: 8 }}>
            <input className="input grow" value={text} maxLength={400} placeholder="Coffee, paper towels…" onChange={(e) => setText(e.target.value)} onPaste={(e) => { const t = e.clipboardData.getData('text'); if (t.includes('\n')) { e.preventDefault(); setText(t); } }} onKeyDown={(e) => e.key === 'Enter' && addExtra()} aria-label="Add your own items, separated by commas" />
            <Button small variant="ghost" disabled={!text.trim()} onClick={addExtra}>Add</Button>
          </div>
        </section>
      </div>
    </>
  );
}
function ShopRow({ i, done, onToggle, onRemove }) {
  return (
    <div className="shop-line">
      <label className={'shop-row check grow' + (done ? ' is-done' : '')}>
        <input type="checkbox" checked={done} onChange={onToggle} />
        <span className="box">{done && <Icon name="check" size={14} stroke={2} />}</span>
        <span className="grow"><span className="shop-t">{itemLine(i)}</span>{i.for.length > 1 && <span className="shop-s">For {i.for.length} dinners</span>}</span>
      </label>
      {onRemove && <button className="shop-x" onClick={onRemove} aria-label={`Remove ${i.name || itemLine(i)} from the list`}><Icon name="close" size={16} /></button>}
    </div>
  );
}

// v25: the recipe photo drifts and grows a little as the page scrolls (parallax), as in ReciMe.
function HeroPhoto({ src, alt }) {
  const ref = useRef(null);
  useEffect(() => {
    const img = ref.current?.firstChild;
    if (!img || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let el = ref.current.parentElement;
    while (el && !/(auto|scroll)/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
    const box = el || window;
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const y = Math.min(400, Math.max(0, el ? el.scrollTop : window.scrollY));
      img.style.transform = `translate3d(0, ${y * 0.28}px, 0) scale(${1 + y / 1400})`;
    }); };
    box.addEventListener('scroll', on, { passive: true });
    on();
    return () => { box.removeEventListener('scroll', on); cancelAnimationFrame(raf); };
  }, [src]);
  return <div className="recipe-hero" ref={ref}><img className="recipe-photo" src={src} alt={alt} /></div>;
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
