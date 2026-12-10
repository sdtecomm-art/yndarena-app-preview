import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNav } from './nav.jsx';
import { WORDMARK } from './assets.js';

// ---------- Icons ----------
const P = {
  home: 'M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z',
  cook: 'M4 10.5h16v6a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 16.5zM2.5 10.5h19M9 7.5c0-1.2 1-1.6 1-3M14 7.5c0-1.2 1-1.6 1-3',
  care: 'M12 3.5c3.2 4 5.5 7.3 5.5 10.2a5.5 5.5 0 0 1-11 0c0-2.9 2.3-6.2 5.5-10.2z',
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  arrow: 'M5 12h13M13 6l6 6-6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.5 3.5 5.2',
  share: 'M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12v7.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V12',
  search: 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM16 16l5 5',
  rotate: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4v4.5H15',
  copy: 'M8 8h11v11H8zM5 15.5H4V4.5h11v1',
  trash: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13',
  undo: 'M9 14 4.5 9.5 9 5M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3',
  redo: 'M15 14l4.5-4.5L15 5M19.5 9.5H10a5.5 5.5 0 0 0 0 11h3',
  layers: 'M12 3.5 21 8l-9 4.5L3 8zM3 12.5l9 4.5 9-4.5M3 16.5 12 21l9-4.5',
  list: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  play: 'M8 5.5v13l10.5-6.5z',
  star: 'M12 3.8l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.4l-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7z',
  gift: 'M4 10h16v10.5H4zM3 6.5h18V10H3zM12 6.5v14M12 6.5C10.5 3 7 3 7 5s3 1.5 5 1.5zM12 6.5C13.5 3 17 3 17 5s-3 1.5-5 1.5z',
  calendar: 'M4 5.5h16v15H4zM4 10h16M8.5 3v4.5M15.5 3v4.5',
  camera: 'M4 7.5h3.5L9 5h6l1.5 2.5H20v12H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  note: 'M5 3.5h10l4 4V20.5H5zM14.5 3.5V8H19M8.5 12.5h7M8.5 16h5',
  edit: 'M15 4.5l4.5 4.5L9 19.5H4.5V15z',
  drop: 'M12 3.5c3.2 4 5.5 7.3 5.5 10.2a5.5 5.5 0 0 1-11 0c0-2.9 2.3-6.2 5.5-10.2z',
  sound: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  mute: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5',
  spark: 'M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5zM18.5 15.5c.3 1.7 1.1 2.5 2.8 2.8-1.7.3-2.5 1.1-2.8 2.8-.3-1.7-1.1-2.5-2.8-2.8 1.7-.3 2.5-1.1 2.8-2.8z',
  send: 'M4.5 12 20 4.5 13.5 20l-2-6.5zM11.5 13.5 20 4.5',
  mic: 'M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7',
  stop: 'M7 7h10v10H7z',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5zM10 20.5h4',
  swap: 'M7 4.5 3.5 8 7 11.5M3.5 8H17M17 12.5l3.5 3.5-3.5 3.5M20.5 16H7',
  shuffle: 'M3.5 7h3.5c4 0 6 10 10 10h3.5M17.5 14l3 3-3 3M3.5 17H7c1.4 0 2.6-1.2 3.6-2.8M13.4 9.8C14.4 8.2 15.6 7 17 7h3.5M17.5 4l3 3-3 3',
  save: 'M5 3.5h11.5L20 7v13.5H4V3.5zM8 3.5V9h8V3.5M7.5 20.5v-6h9v6',
  bag: 'M5 8h14l-1 12.5H6zM9 8V6.5a3 3 0 0 1 6 0V8',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.5h.01',
  mail: 'M3.5 6h17v12.5h-17zM3.5 6.5l8.5 6.5 8.5-6.5',
  chevron: 'M9 5l7 7-7 7',
  more: 'M5.5 12h.01M12 12h.01M18.5 12h.01',
  hand: 'M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 6.5-6 6.5-2.6 0-4.2-1.3-5.4-3.4L3.8 14a1.4 1.4 0 0 1 2.3-1.6L8 15',
  phone: 'M7.5 3h9a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  wash: 'M4 12h16M5.5 12v3.5a4 4 0 0 0 4 4h5a4 4 0 0 0 4-4V12M12 3.5c1.6 2 2.8 3.6 2.8 5a2.8 2.8 0 0 1-5.6 0c0-1.4 1.2-3 2.8-5z',
  air: 'M3.5 9h11a2.5 2.5 0 1 0-2.5-2.5M3.5 13h15a2.5 2.5 0 1 1-2.5 2.5M3.5 17h7',
  stand: 'M5 4.5h3v15H5zM10.5 4.5h3v15h-3zM16 4.5h3v15h-3zM3.5 19.5h17',
  heat: 'M12 3.5c1 3-2.5 4.5-2.5 8a3.5 3.5 0 0 0 7 0c0-1.8-1-3-1.8-4-.2 1.3-.9 2-1.7 2.2.4-2.3-.2-4.6-1-6.2zM5 20.5h14',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8M12 17h.01',
  external: 'M14 4.5h5.5V10M19.5 4.5 11 13M17 13.5v5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5',
  bookmark: 'M6.5 3.5h11v17L12 16.2l-5.5 4.3z',
};

export function Icon({ name, size = 22, stroke = 1.5, fill = 'none', className = '' }) {
  return (
    <svg className={'icon ' + className} width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name]} />
    </svg>
  );
}

// ---------- 3D art (v18, 2026-12-07) ----------
// Volumetric symbols for the larger, illustrative spots only: feature tiles and row badges at 28 px or more.
// Controls, the tab bar and inline icons stay as line icons: they need states and read better small.
const ART = Object.fromEntries(Object.entries(import.meta.glob('./assets/3d/*.webp', { eager: true, import: 'default' }))
  .map(([k, v]) => [k.split('/').pop().replace('.webp', ''), v]));
export const hasArt = (name) => !!ART[name];
export function Art({ name, size = 32, className = '' }) {
  return <img className={'art3d ' + className} src={ART[name]} width={size} height={size} alt="" aria-hidden="true" draggable="false" />;
}

// ---------- Gifts and Gatherings, everywhere but small (v21, 2026-12-09, owner) ----------
// Not tabs any more: a quiet line in the places where they make sense, so people find them over time.
const OFF = {
  gift: { icon: 'gift', t: 'Gift dates', s: 'A reminder 21 and 10 days before', go: (nav) => nav.switchTab('gifts') },
  gathering: { icon: 'people', t: 'Hosting soon?', s: 'Share a list, guests pick what they bring', go: (nav) => nav.switchTab('gatherings') },
};
export function OffTabLink({ kind, style, title, sub }) {
  const nav = useNav();
  const o = OFF[kind];
  return (
    <button className="off-link" style={style} onClick={() => o.go(nav)}>
      <span className="off-ico" aria-hidden="true"><Icon name={o.icon} size={16} /></span>
      <span className="grow"><span className="off-t">{title || o.t}</span><span className="off-s">{sub || o.s}</span></span>
      <Icon name="chevron" size={14} />
    </button>
  );
}

// ---------- Brand ----------
export function Sprig({ className = '', color, style }) {
  return <span className={'sprig ' + className} style={{ ...(color ? { background: color } : {}), ...style }} aria-hidden="true" />;
}

export function Wordmark({ height = 40 }) {
  return <img className="wordmark" src={WORDMARK} alt="Yndarena, turning houses into homes" style={{ height }} />;
}

// ---------- Buttons ----------
export function Button({ children, variant = 'primary', arrow = false, small = false, block = false, icon, className = '', ...rest }) {
  return (
    <button className={`btn btn-${variant}${small ? ' btn-sm' : ''}${block ? ' btn-block' : ''} ${className}`} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      <span>{children}</span>
      {/* `arrow` is accepted for compatibility; primary buttons no longer show one. */}
    </button>
  );
}

export function IconButton({ name, label, onClick, className = '', active, disabled, size = 22 }) {
  return (
    <button className={'icon-btn ' + className + (active ? ' is-active' : '')} onClick={onClick} aria-label={label} title={label} disabled={disabled}>
      <Icon name={name} size={size} />
    </button>
  );
}

export function Kicker({ children, className = '' }) {
  return <div className={'kicker ' + className}>{children}</div>;
}

export function Chip({ children, active, onClick, className = '' }) {
  return (
    <button className={'chip' + (active ? ' is-active' : '') + ' ' + className} onClick={onClick} aria-pressed={!!active}>
      {children}
    </button>
  );
}

export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={'segmented ' + className} role="tablist">
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} className={value === o.id ? 'is-active' : ''} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ value, onDec, onInc, label }) {
  return (
    <div className="stepper">
      <button onClick={onDec} aria-label="Less"><Icon name="minus" size={16} /></button>
      <span>{label ?? value}</span>
      <button onClick={onInc} aria-label="More"><Icon name="plus" size={16} /></button>
    </div>
  );
}

export function Stars({ value, onChange, size = 26 }) {
  return (
    <div className="stars" role={onChange ? 'radiogroup' : undefined}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={!onChange} onClick={() => onChange && onChange(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={n <= value ? 'on' : ''}>
          <Icon name="star" size={size} fill={n <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  );
}

// Preview notes stay out of the customer screens (minimal pass, 2026-11-10): what is simulated is listed in the
// review panel. Only notes a tester needs to get in (sign-in) or reset the demo keep showing, with `keep`.
export function DemoNote({ children, className = '', keep }) {
  if (!keep) return null;
  return (
    <div className={'demo-note ' + className}>
      <span className="demo-dot" />
      <span>{children}</span>
    </div>
  );
}

export function Meta({ icon, children }) {
  return (
    <span className="meta">
      <Icon name={icon} size={15} />
      {children}
    </span>
  );
}

// ---------- Screen chrome ----------
export function TopBar({ title, onBack, right, transparent, close }) {
  const nav = useNav();
  const back = onBack || (() => nav.pop());
  return (
    <header className={'topbar' + (transparent ? ' is-transparent' : '')}>
      <IconButton name={close ? 'close' : 'back'} label={close ? 'Close' : 'Back'} onClick={back} />
      <div className="topbar-title">{title}</div>
      <div className="topbar-right">{right}</div>
    </header>
  );
}

export function Screen({ children, className = '', bar }) {
  return (
    <div className={'screen ' + className}>
      {bar}
      <div className="screen-scroll">{children}</div>
    </div>
  );
}

// Two-step confirmation inside the UI (no native dialogs, which some webviews block).
export function ConfirmTap({ render, onConfirm, ms = 3500 }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), ms); return () => clearTimeout(t); }, [armed, ms]);
  return render(armed, () => { if (armed) { setArmed(false); onConfirm(); } else setArmed(true); });
}

// ---------- Sheet ----------
export function Sheet({ open, onClose, title, children, tall }) {
  const [show, setShow] = useState(open);
  const box = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => { if (open) setShow(true); }, [open]);
  // v20 (2026-12-09): a real modal. Focus moves in and stays in, Escape closes, the screen behind is inert,
  // and focus goes back to what opened it.
  useEffect(() => {
    if (!open || !show) return;
    const before = document.activeElement;
    const host = document.getElementById('sheet-root');
    const behind = host?.parentElement ? [...host.parentElement.children].filter((x) => x !== host && !x.inert && !x.classList.contains('toast')) : [];
    const els = () => [...(box.current?.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])') || [])];
    behind.forEach((x) => { x.inert = true; });
    requestAnimationFrame(() => { const f = els(); (f.find((x) => !x.matches('.sheet-head .icon-btn')) || f[0] || box.current)?.focus({ preventScroll: true }); });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current?.(); return; }
      if (e.key !== 'Tab') return;
      const f = els(); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!box.current.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('keydown', onKey, true); behind.forEach((x) => { x.inert = false; }); before?.focus?.({ preventScroll: true }); };
  }, [open, show]);
  if (!show) return null;
  // Sheets render above the tab bar, inside the phone frame.
  const host = document.getElementById('sheet-root') || document.body;
  return createPortal(
    <div className={'sheet-wrap' + (open ? ' is-open' : ' is-closing')} onAnimationEnd={() => !open && setShow(false)}>
      <div className="sheet-scrim" onClick={onClose} />
      <div ref={box} tabIndex={-1} className={'sheet' + (tall ? ' is-tall' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-grip" />
        {title && (
          <div className="sheet-head">
            <h3>{title}</h3>
            <IconButton name="close" label="Close" onClick={onClose} />
          </div>
        )}
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    host,
  );
}

// ---------- Toast ----------
const ToastCtx = createContext({ show: () => {}, toast: null });
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const t = useRef();
  const t2 = useRef();
  // Shown for 2.6 s, then it fades and sinks away over 0.6 s instead of vanishing. With an action (Undo) it stays
  // 4.5 s so there is time to tap it.
  const show = useCallback((msg, opt = {}) => {
    setToast({ msg, action: opt.action || null, k: Date.now(), leaving: false });
    clearTimeout(t.current); clearTimeout(t2.current);
    t.current = setTimeout(() => {
      setToast((x) => x && { ...x, leaving: true });
      t2.current = setTimeout(() => setToast(null), 600);
    }, opt.action ? 4500 : 2600);
  }, []);
  const hide = useCallback(() => { clearTimeout(t.current); clearTimeout(t2.current); setToast(null); }, []);
  return <ToastCtx.Provider value={{ show, hide, toast }}>{children}</ToastCtx.Provider>;
}
export function ToastHost() {
  const { toast, hide } = useContext(ToastCtx);
  if (!toast) return null;
  return (
    <div key={toast.k} className={'toast' + (toast.action ? ' has-action' : '') + (toast.leaving ? ' is-leaving' : '')} role="status">
      <span>{toast.msg}</span>
      {toast.action && <button className="toast-act" onClick={() => { toast.action.fn(); hide(); }}>{toast.action.label}</button>}
    </div>
  );
}
export const useToast = () => useContext(ToastCtx).show;

// ---------- Media ----------
// A space reserved for a real photo (owner, 2026-11-10): no drawing in its place. It names the shot so the
// photographer knows what goes there; it never pretends to be the photo.
export function PhotoSlot({ shot, ratio = '4 / 3', className = '', small }) {
  return (
    <figure className={'photo-slot' + (small ? ' is-small' : '') + ' ' + className} style={{ aspectRatio: ratio }} aria-label={`Photo coming: ${shot}`} title={shot} data-shot={shot}>
      <span className="ps-ico" aria-hidden="true"><Icon name="camera" size={small ? 16 : 20} /></span>
      <span className="ps-tag">Photo</span>
    </figure>
  );
}
export function PhotoPending({ children, className = '', tag = 'Photo pending' }) {
  return (
    <div className={'photo-pending ' + className}>
      {children}
      <span className="photo-tag">{tag}</span>
    </div>
  );
}

export async function readPhoto(file) {
  const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const max = 720, k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.72);
}

export function Empty({ title, children, action, art }) {
  return (
    <div className="empty">
      {art && hasArt(art) ? <Art name={art} size={88} className="empty-art" /> : <Sprig className="empty-sprig" />}
      <h4>{title}</h4>
      <p>{children}</p>
      {action}
    </div>
  );
}
