import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Icon } from './ui.jsx';
import sprigSrc from './media/package/yndarena-rosemary-sprig.webp';

// Celebrations (v16): a moment of the brand, not a slot machine. White paper, a lilac glow, a rosemary laurel
// that opens around a violet seal, lilac petals drifting, and a soft chime. One at a time; Continue closes it.

// ---------- Sound: synthesized, so it stays light and on brand (no music files) ----------
let ctx = null;
function audio() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// A soft, wooden-bell note: sine with a quiet octave and a fast fade.
function bell(ac, t, freq, vol = 0.18, len = 1.6) {
  for (const [mult, v] of [[1, 1], [2, 0.22], [3, 0.06]]) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = freq * mult;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len / mult);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.05);
  }
}
// The same notes are used to score the showcase video (see scripts), so app and video sound alike.
export const CHIMES = {
  small: [[0, 659.25], [0.12, 987.77]], // E5, B5
  big: [[0, 523.25], [0.11, 659.25], [0.22, 783.99], [0.36, 1046.5]], // C5 E5 G5 C6
  grand: [[0, 392.0], [0.12, 523.25], [0.24, 659.25], [0.36, 783.99], [0.52, 1046.5], [0.7, 1318.5]],
};
export function chime(tier = 'small') {
  const ac = audio(); if (!ac) return;
  const t0 = ac.currentTime + 0.03;
  for (const [dt, f] of CHIMES[tier] || CHIMES.small) bell(ac, t0 + dt, f, tier === 'small' ? 0.16 : 0.14);
}

// ---------- Overlay ----------
const Ctx = createContext({ celebrate: () => {} });
export const useCelebrate = () => useContext(Ctx).celebrate;

export function CelebrationProvider({ children, sound = true, onSound }) {
  const [queue, setQueue] = useState([]);
  const celebrate = useCallback((item) => setQueue((q) => [...q, item]), []);
  const current = queue[0];
  // v25: tells whoever waits (the cooked rating) that the last celebration closed.
  const had = useRef(false);
  useEffect(() => { if (queue.length) had.current = true; else if (had.current) { had.current = false; window.dispatchEvent(new Event('celebrations-done')); } }, [queue.length]);
  return (
    <Ctx.Provider value={{ celebrate }}>
      {children}
      {current && <Celebration key={current.key} item={current} sound={sound} onSound={onSound} onDone={() => setQueue((q) => q.slice(1))} />}
    </Ctx.Provider>
  );
}

const PETALS = 22;
export function Celebration({ item, onDone, sound = true, onSound, embedded = false }) {
  const root = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const tier = item.tier || 'small';
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (sound) chime(tier);
    if (reduce || !root.current) return;
    // Petals drift out from the seal, slowly, and fade.
    root.current.querySelectorAll('.cel-petal').forEach((p, i) => {
      const a = (i / PETALS) * Math.PI * 2 + (i % 3) * 0.3;
      const dist = 120 + (i % 5) * 38 + (tier === 'small' ? 0 : 50);
      const dx = Math.cos(a) * dist, dy = Math.sin(a) * dist * 0.9 + 60;
      const rot = (i * 47) % 360;
      p.animate([
        { transform: `translate(-50%, -50%) rotate(${rot}deg) scale(.3)`, opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.35}px), calc(-50% + ${dy * 0.25 - 30}px)) rotate(${rot + 60}deg) scale(1)`, opacity: 1, offset: 0.3 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${rot + 160}deg) scale(.8)`, opacity: 0 },
      ], { duration: 2200 + (i % 4) * 300, delay: 250 + (i % 6) * 40, easing: 'cubic-bezier(.2, .6, .3, 1)', fill: 'both' });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { setLeaving(true); setTimeout(onDone, 380); };
  // v20: keyboard and screen readers. Focus lands on Continue; Escape closes it like Continue.
  useEffect(() => {
    root.current?.querySelector('.cel-btn')?.focus({ preventScroll: true });
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={root} className={'cel cel-' + tier + (leaving ? ' is-leaving' : '') + (embedded ? ' is-embedded' : '')} role="dialog" aria-modal="true" aria-label={item.title}>
      <div className="cel-glow" aria-hidden="true" />
      <div className="cel-ring" aria-hidden="true" /><div className="cel-ring is-2" aria-hidden="true" />
      <div className="cel-petals" aria-hidden="true">{Array.from({ length: PETALS }, (_, i) => <span key={i} className="cel-petal" />)}</div>
      {onSound && (
        <button className="cel-sound" aria-pressed={sound} aria-label={sound ? 'Sound on. Tap to mute' : 'Sound off. Tap to turn on'}
          onClick={() => { const on = !sound; onSound(on); if (on) chime('small'); }}>
          <Icon name={sound ? 'sound' : 'mute'} size={20} />
        </button>
      )}
      <div className="cel-body">
        <div className="cel-seal-wrap">
          {tier !== 'small' && <><img className="cel-laurel is-l" src={sprigSrc} alt="" aria-hidden="true" /><img className="cel-laurel is-r" src={sprigSrc} alt="" aria-hidden="true" /></>}
          <div className="cel-seal">{item.badge ? <span className="cel-num">{item.badge}</span> : <Icon name={item.icon || 'star'} size={tier === 'small' ? 30 : 34} stroke={1.6} />}</div>
        </div>
        <div className="cel-group">{item.group}</div>
        <h2 className="cel-title">{item.title}</h2>
        <p className="cel-sub">{item.sub}</p>
        {item.reward && <div className="cel-reward"><Icon name="gift" size={16} /><span>{item.reward}</span></div>}
        <button className="btn btn-primary btn-block cel-btn" onClick={close}><span>Continue</span></button>
      </div>
    </div>
  );
}
