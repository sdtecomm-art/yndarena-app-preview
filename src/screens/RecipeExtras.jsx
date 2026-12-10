// v25 (owner, 2026-12-10): recipe extras seen in the recipe apps people like, in Yndarena's style.
// Nutrition per serving (public USDA data), cooking step by step, a cooked log with stars and a note,
// and adding chosen ingredients to the grocery list.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../store.jsx';
import { Button, Icon, IconButton, Sheet, useToast, Art, hasArt } from '../ui.jsx';
import { NUTRITION } from '../data/nutrition.js';
import { iso, fromIso, fmtShort } from '../lib.js';

const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// A number that counts up once it is on screen.
function useInView(ref) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el || seen) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el); return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}
function CountUp({ to, on, dec = 0 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!on) return;
    if (reduce()) { setV(to); return; }
    let raf; const t0 = performance.now(), d = 900;
    const tick = (t) => { const p = Math.min(1, (t - t0) / d); setV(to * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [on, to]);
  return <>{v.toFixed(dec)}</>;
}

// ---------- Nutrition ----------
export function NutritionCard({ id }) {
  const n = NUTRITION[id];
  const ref = useRef(null);
  const on = useInView(ref);
  const [more, setMore] = useState(false);
  if (!n) return null;
  // Share of calories from each macro (4, 4 and 9 kcal per gram).
  const kc = { protein: n.protein * 4, carbs: n.carbs * 4, fat: n.fat * 9 };
  const tot = kc.protein + kc.carbs + kc.fat || 1;
  const R = 44, L = 2 * Math.PI * R;
  let off = 0;
  const arcs = [['protein', 'var(--c-violet)'], ['carbs', '#d9b45a'], ['fat', '#8fae7d']].map(([k, c]) => {
    const len = (kc[k] / tot) * L; const a = { k, c, len, off }; off += len; return a;
  });
  return (
    <section className="recipe-sec nut" ref={ref} aria-label="Nutrition per serving">
      <div className="row-between"><h2 className="h2 art-h">{hasArt('nutrition') && <Art name="nutrition" size={36} className={on ? 'art-pop' : 'art-wait'} />}Nutrition</h2><span className="small">Per serving</span></div>
      <div className="nut-row">
        <svg className={'nut-ring' + (on ? ' is-on' : '')} viewBox="0 0 110 110" aria-hidden="true">
          <circle cx="55" cy="55" r={R} className="nut-track" />
          {arcs.map((a, i) => (
            <circle key={a.k} cx="55" cy="55" r={R} stroke={a.c} className="nut-arc"
              style={{ strokeDasharray: `${on ? Math.max(0, a.len - 3) : 0} ${L}`, strokeDashoffset: -a.off, transitionDelay: `${i * 0.18}s` }} />
          ))}
        </svg>
        <div className="nut-kcal"><strong><CountUp to={n.kcal} on={on} /></strong><span>calories</span></div>
        <ul className="nut-macros">
          {[['Protein', n.protein, 'var(--c-violet)'], ['Carbs', n.carbs, '#d9b45a'], ['Fat', n.fat, '#8fae7d']].map(([l, g, c]) => (
            <li key={l}><span className="nut-dot" style={{ background: c }} />{l}<strong><CountUp to={g} on={on} /> g</strong></li>
          ))}
        </ul>
      </div>
      <button className="link" style={{ marginTop: 10 }} onClick={() => setMore(!more)} aria-expanded={more}>{more ? 'Less' : 'Fiber, saturated fat and sodium'}</button>
      {more && <ul className="nut-more"><li>Fiber <strong>{n.fiber} g</strong></li><li>Saturated fat <strong>{n.satfat} g</strong></li><li>Sodium <strong>{n.sodium} mg</strong></li></ul>}
      <p className="small muted" style={{ marginTop: 10 }}>An estimate from USDA FoodData Central. It changes with brands and how much each person serves. One serving is the whole recipe divided by the servings it makes.</p>
    </section>
  );
}

// ---------- Cooked log: stars and a note ----------
export const cookedFor = (user, id) => (user.cook?.cooked || []).filter((c) => c.id === id).sort((a, b) => (a.date < b.date ? 1 : -1));

export function Stars({ value = 0, onChange, size = 30, pop }) {
  return (
    <div className={'stars' + (onChange ? ' is-input' : '')} role={onChange ? 'radiogroup' : 'img'} aria-label={onChange ? 'Rating' : `${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const on = i <= value;
        const star = (
          <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={on ? 'is-on' : ''} style={pop && on ? { animationDelay: `${(i - 1) * 0.06}s` } : undefined}>
            <path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
          </svg>
        );
        return onChange
          ? <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onClick={() => onChange(i === value ? 0 : i)}>{star}</button>
          : <span key={i}>{star}</span>;
      })}
    </div>
  );
}

export function RateSheet({ open, onClose, r, date }) {
  const { user, updateUser } = useStore();
  const toast = useToast();
  const entry = (user.cook?.cooked || []).find((c) => c.id === r.id && c.date === date);
  const [stars, setStars] = useState(entry?.stars || 0);
  const [note, setNote] = useState(entry?.note || '');
  useEffect(() => { if (open) { setStars(entry?.stars || 0); setNote(entry?.note || ''); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => {
    updateUser((u) => { const c = (u.cook?.cooked || []).find((x) => x.id === r.id && x.date === date); if (c) { c.stars = stars || undefined; c.note = note.trim().slice(0, 280) || undefined; } });
    if (stars || note.trim()) toast('Saved to your cooked log.');
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="How did it go?">
      {hasArt('star-rate') && <Art name="star-rate" size={64} className="art-spin rate-art" />}
      <p className="small" style={{ marginTop: 0 }}>{r.name}</p>
      <Stars value={stars} onChange={setStars} size={36} pop />
      <label className="kicker" htmlFor="cook-note" style={{ display: 'block', marginTop: 18 }}>Notes to self</label>
      <textarea id="cook-note" className="input cook-note" rows={3} maxLength={280} value={note} placeholder="Less salt next time, the kids loved it…" onChange={(e) => setNote(e.target.value)} />
      <Button block onClick={save} style={{ marginTop: 14 }}>Save</Button>
    </Sheet>
  );
}

export function CookedLog({ r }) {
  const { user, updateUser, today } = useStore();
  const [rate, setRate] = useState(null);
  const log = cookedFor(user, r.id);
  if (!log.length) return null;
  const day = iso(today);
  const rated = log.filter((c) => c.stars);
  const avg = rated.length ? Math.round(rated.reduce((s, c) => s + c.stars, 0) / rated.length) : 0;
  const again = () => {
    if (!log.some((c) => c.date === day)) updateUser((u) => { u.cook.cooked = [...(u.cook.cooked || []), { date: day, id: r.id }]; });
    setRate(day);
  };
  return (
    <section className="recipe-sec cooked-log">
      <div className="row-between">
        <h2 className="cooked-script art-h">{hasArt('cook-done') && <Art name="cook-done" size={40} className="art-pop" />}Cooked</h2>
        <button className="link" onClick={again}>{log.some((c) => c.date === day) ? 'Rate today' : 'Log again'}</button>
      </div>
      <p className="small" style={{ margin: '2px 0 8px' }}><Icon name="check" size={14} /> Cooked {log.length} {log.length === 1 ? 'time' : 'times'} · last {fmtShort(fromIso(log[0].date))}</p>
      {avg > 0 && <Stars value={avg} size={22} />}
      {log.filter((c) => c.note).slice(0, 3).map((c) => (
        <button key={c.date} className="cooked-note" onClick={() => setRate(c.date)}>
          <span className="small muted">{fmtShort(fromIso(c.date))}</span>{c.note}
        </button>
      ))}
      <RateSheet open={!!rate} onClose={() => setRate(null)} r={r} date={rate || day} />
    </section>
  );
}

// ---------- Add chosen ingredients to the grocery list ----------
export function AddIngredientsSheet({ open, onClose, r, lines }) {
  const { updateUser } = useStore();
  const toast = useToast();
  const [sel, setSel] = useState(() => new Set(lines.map((_, i) => i)));
  useEffect(() => { if (open) setSel(new Set(lines.map((_, i) => i))); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = sel.size === lines.length;
  const add = () => {
    const picked = lines.filter((_, i) => sel.has(i));
    updateUser((u) => { u.cook = u.cook || {}; u.cook.extra = [...(u.cook.extra || []), ...picked.map((t, i) => ({ id: 'x' + Date.now() + i, text: t.slice(0, 60) }))]; });
    toast(`${picked.length} ${picked.length === 1 ? 'item' : 'items'} added to Groceries.`);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Add ingredients" tall>
      <div className="row-between" style={{ marginBottom: 6 }}>
        <span className="small">{r.name}</span>
        <button className="link" onClick={() => setSel(all ? new Set() : new Set(lines.map((_, i) => i)))}>{all ? 'Deselect all' : 'Select all'}</button>
      </div>
      <ul className="add-ing">
        {lines.map((t, i) => (
          <li key={t + i}>
            <button className={'add-ing-row' + (sel.has(i) ? ' is-on' : '')} role="checkbox" aria-checked={sel.has(i)}
              onClick={() => setSel((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; })}>
              <span className="grow">{t}</span>
              <span className="add-box" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M5 10.5l3.2 3.2L15 7" /></svg></span>
            </button>
          </li>
        ))}
      </ul>
      <Button block disabled={!sel.size} onClick={add} style={{ marginTop: 14 }}>{sel.size ? `Add ${sel.size} to Groceries` : 'Pick at least one'}</Button>
    </Sheet>
  );
}

// ---------- Cook step by step ----------
export function CookMode({ open, onClose, r, steps, renderStep, onFinish }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const start = useRef(null);
  useEffect(() => { if (open) setI(0); }, [open]);
  useEffect(() => {
    if (!open) return;
    // Keep the screen awake while cooking, where the browser allows it.
    let lock = null;
    navigator.wakeLock?.request?.('screen').then((l) => { lock = l; }).catch(() => {});
    const onKey = (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); lock?.release?.().catch(() => {}); };
  }); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null;
  const n = steps.length;
  const last = i === n - 1;
  function go(d) { const j = i + d; if (j < 0 || j >= n) return; setDir(d); setI(j); }
  const host = document.getElementById('sheet-root') || document.body;
  return createPortal(
    <div className="cook-mode" role="dialog" aria-modal="true" aria-label={`Cooking ${r.name}`}
      onTouchStart={(e) => { start.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - (start.current ?? 0); if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }}>
      <div className="cm-top">
        <div className="cm-bars" aria-hidden="true">{steps.map((_, k) => <span key={k} className={k < i ? 'is-done' : k === i ? 'is-now' : ''} />)}</div>
        <IconButton name="close" label="Close" onClick={onClose} />
      </div>
      <div className="cm-body" key={i} style={{ '--dir': dir }}>
        <div className="cm-step">Step {i + 1} <span>of {n}</span></div>
        <p className="cm-text">{renderStep(steps[i])}</p>
      </div>
      <div className="cm-nav">
        <button className="cm-prev" onClick={() => go(-1)} disabled={i === 0} aria-label="Previous step"><Icon name="back" size={22} /></button>
        {last
          ? <Button block onClick={() => { onClose(); onFinish?.(); }}>Done cooking</Button>
          : <Button block onClick={() => go(1)}>Next step</Button>}
      </div>
    </div>,
    host,
  );
}
