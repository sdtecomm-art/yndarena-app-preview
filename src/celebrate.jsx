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
  if (ctx.state === 'suspended' && ctx.resume && !(ctx instanceof (window.OfflineAudioContext || Object))) ctx.resume().catch(() => {});
  return ctx;
}
// v26.2 (owner, 2026-12-10): warmer sounds, one family per kind of moment, all made here (no files, no licences).
// Everything goes through a soft low-pass and a small room, so it sounds like a kitchen, not a phone.
let bus = null;
function out(ac) {
  if (bus && bus.ac === ac) return bus.in;
  const input = ac.createGain(), warm = ac.createBiquadFilter(), dry = ac.createGain(), wet = ac.createGain(), room = ac.createConvolver(), master = ac.createGain();
  warm.type = 'lowpass'; warm.frequency.value = 3400; warm.Q.value = 0.4;
  // A short, dark room: decaying noise, 1.2 s.
  const len = Math.floor(ac.sampleRate * 1.2), ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  room.buffer = ir; dry.gain.value = 0.82; wet.gain.value = 0.22; master.gain.value = 1.6;
  input.connect(warm); warm.connect(dry).connect(master); warm.connect(room).connect(wet).connect(master); master.connect(ac.destination);
  bus = { ac, in: input };
  return input;
}
// One struck note made of partials [ratio, level, decay seconds].
function strike(ac, t, freq, vol, partials) {
  const dest = out(ac);
  for (const [r, v, d] of partials) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = freq * r;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(dest); o.start(t); o.stop(t + d + 0.05);
  }
}
const VOICES = {
  marimba: [[1, 1, 1.1], [3.93, 0.28, 0.18], [9.2, 0.05, 0.06]], // rosewood bar: round, short
  kalimba: [[1, 1, 1.6], [5.4, 0.16, 0.25], [11.2, 0.04, 0.08]], // thumb piano: soft pluck, longer ring
  musicbox: [[1, 0.8, 1.8], [2, 0.18, 0.9], [4.2, 0.08, 0.3]], // music box comb: small and bright
  glass: [[1, 0.7, 2.2], [2.32, 0.3, 1.4], [4.25, 0.12, 0.6]], // a glass rung with a finger
};
function knock(ac, t, vol = 0.3) { // a knuckle on a wooden board
  const n = ac.createBufferSource(), buf = ac.createBuffer(1, ac.sampleRate * 0.08, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
  const f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 3; g.gain.value = vol;
  n.buffer = buf; n.connect(f).connect(g).connect(out(ac)); n.start(t);
  strike(ac, t, 180, vol * 0.5, [[1, 1, 0.12]]);
}
function drop(ac, t, vol = 0.22) { // a water drop: a quick upward plip
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.09);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g).connect(out(ac)); o.start(t); o.stop(t + 0.2);
}
function pad(ac, t, freqs, vol = 0.05, len = 2.4) { // a warm swell under the grand moments
  for (const f of freqs) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out(ac)); o.start(t); o.stop(t + len + 0.1);
  }
}
const N = { G3: 196, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G6: 1568 };
// Which family each kind of moment uses. Small moments are short; big and grand ones go further up.
export const SOUND_OF = { Cooking: 'kitchen', 'Weekly rhythm': 'kitchen', 'Board care': 'board', 'Family recipes': 'family', 'Gift dates': 'gift', Gatherings: 'gathering' };
export function playSound(kind = 'kitchen', tier = 'small') {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + 0.04, big = tier !== 'small', grand = tier === 'grand';
  const run = (voice, notes, vol, step) => notes.forEach((n, i) => strike(ac, t + i * step, N[n], vol, VOICES[voice]));
  if (kind === 'board') { // knock on the board, a drop, then two wooden notes
    knock(ac, t); drop(ac, t + 0.16); drop(ac, t + 0.3, 0.14);
    run('marimba', big ? ['G4', 'C5', 'E5', 'G5'] : ['C5', 'G5'], 0.2, 0.13);
    return;
  }
  if (kind === 'family') return run('kalimba', big ? ['C4', 'E4', 'G4', 'C5', 'E5'] : ['E4', 'G4', 'C5'], 0.24, 0.16);
  if (kind === 'gift') return run('musicbox', big ? ['G5', 'E5', 'C6', 'G5', 'E6'] : ['E5', 'G5', 'C6'], 0.16, 0.14);
  if (kind === 'gathering') { strike(ac, t, N.E6, 0.12, VOICES.glass); strike(ac, t + 0.07, N.G6 * 0.94, 0.1, VOICES.glass); run('marimba', ['C5', 'E5', 'G5', 'C6'].slice(0, big ? 4 : 2), 0.16, 0.12); return; }
  // kitchen: a wooden marimba, rising
  const notes = grand ? ['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6'] : big ? ['G4', 'C5', 'E5', 'G5'] : ['E5', 'G5'];
  run('marimba', notes, 0.26, grand ? 0.11 : 0.12);
  if (big) pad(ac, t + notes.length * 0.1, grand ? [N.C4, N.E4, N.G4, N.C5] : [N.C4, N.G4], grand ? 0.045 : 0.03, grand ? 3 : 2);
}
// The notes the showcase video was scored with (kept so the video and its scripts still match).
export const CHIMES = {
  small: [[0, 659.25], [0.12, 987.77]],
  big: [[0, 523.25], [0.11, 659.25], [0.22, 783.99], [0.36, 1046.5]],
  grand: [[0, 392.0], [0.12, 523.25], [0.24, 659.25], [0.36, 783.99], [0.52, 1046.5], [0.7, 1318.5]],
};
export function chime(tier = 'small') { playSound('kitchen', tier); }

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
    if (sound) playSound(item.sound || SOUND_OF[item.group], tier);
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

// Renders one sound to a buffer, for the owner's review files. Not used by the app itself.
export async function renderSound(kind, tier, seconds = 4) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const off = new OAC(2, 44100 * seconds, 44100);
  const keep = ctx; ctx = off; bus = null;
  try { playSound(kind, tier); } finally { ctx = keep; bus = null; }
  return off.startRendering();
}
