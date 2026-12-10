import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Icon, Art, hasArt } from './ui.jsx';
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

// v26 (owner, 2026-12-10): celebrations as in ReciMe's "Nice one chef", in our brand. The screen floods violet from
// the middle, rosemary leaves, lilac petals and wood chips burst out and settle around a handwritten title, then the
// line, the reward and the buttons rise. One at a time; Continue (or the X) closes it.
const PIECES = 26;
const ART_FOR = { cook: 'cook-done', drop: 'water-test', hand: 'board-oiling', gift: 'gifts', note: 'family-recipes', people: 'gatherings' };
export function Celebration({ item, onDone, sound = true, onSound, embedded = false }) {
  const root = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const tier = item.tier || 'small';
  const art = item.art || ART_FOR[item.icon];
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (sound) chime(tier);
    if (!root.current) return;
    // Each piece bursts from the middle, then drifts down a little and stays, as confetti that has landed.
    root.current.querySelectorAll('.cel-piece').forEach((p, i) => {
      const side = i % 2 ? 1 : -1;
      const a = (i / PIECES) * Math.PI * 2 + (i % 3) * 0.25;
      const rx = side * (112 + ((i * 37) % 64)), ry = Math.sin(a) * 165 + 10;
      const bx = rx * 1.25, by = ry * 1.15 - 70;
      const rot = (i * 53) % 360, spin = side * (120 + (i % 4) * 50);
      const end = `translate(${rx}px, ${ry + 26}px) rotate(${rot + spin}deg)`;
      if (reduce) { p.style.transform = end; p.style.opacity = 1; return; }
      p.animate([
        { transform: `translate(0, 0) rotate(${rot}deg) scale(.2)`, opacity: 0 },
        { transform: `translate(${bx}px, ${by}px) rotate(${rot + spin * 0.6}deg) scale(1)`, opacity: 1, offset: 0.35 },
        { transform: end, opacity: 1 },
      ], { duration: 1500 + (i % 5) * 180, delay: 320 + (i % 7) * 30, easing: 'cubic-bezier(.15, .7, .3, 1)', fill: 'both' });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { setLeaving(true); setTimeout(onDone, 380); };
  useEffect(() => {
    root.current?.querySelector('.cel-btn')?.focus({ preventScroll: true });
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const share = async () => { try { await navigator.share({ title: item.title, text: `${item.title}. ${item.sub}` }); } catch (e) { /* closed */ } };
  return (
    <div ref={root} className={'cel cel-' + tier + (leaving ? ' is-leaving' : '') + (embedded ? ' is-embedded' : '')} role="dialog" aria-modal="true" aria-label={item.title}>
      <div className="cel-flood" aria-hidden="true" />
      <div className="cel-pieces" aria-hidden="true">{Array.from({ length: PIECES }, (_, i) => <span key={i} className={'cel-piece is-' + (i % 5)} />)}</div>
      {onSound && (
        <button className="cel-sound" aria-pressed={sound} aria-label={sound ? 'Sound on. Tap to mute' : 'Sound off. Tap to turn on'}
          onClick={() => { const on = !sound; onSound(on); if (on) chime('small'); }}>
          <Icon name={sound ? 'sound' : 'mute'} size={20} />
        </button>
      )}
      <button className="cel-x" onClick={close} aria-label="Close"><Icon name="close" size={18} /></button>
      <div className="cel-body">
        {item.badge ? <div className="cel-badge">{item.badge}</div> : art && hasArt(art) ? <Art name={art} size={96} className="cel-art" /> : null}
        <h2 className="cel-script"><span>{item.script || item.title}</span></h2>
        <p className="cel-sub">{item.script ? item.title + '. ' : ''}{item.sub}</p>
        {item.reward && <div className="cel-reward"><Icon name="gift" size={16} /><span>{item.reward}</span></div>}
      </div>
      <div className="cel-actions">
        <button className="btn btn-block cel-btn" onClick={close}><span>Continue</span></button>
        {typeof navigator !== 'undefined' && navigator.share && <button className="cel-share" onClick={share}><Icon name="send" size={15} /> Share</button>}
      </div>
    </div>
  );
}
