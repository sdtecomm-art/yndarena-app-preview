// v23.2 (owner, 2026-12-10): each Home picks a small kitchen character as its profile picture, shown with the
// Home's name at the top of the app (as recipe apps do with an avatar), in place of a bare "Home No.".
// The kitchen assistant keeps its own symbol and the name the Home gives it. Art: src/assets/3d/pal-<key>(-happy).webp.
import { useStore } from './store.jsx';
import { Art, hasArt } from './ui.jsx';

export const PALS = [
  { key: 'olive', label: 'Olive sprig', name: 'Olive', stand: 'x-mediterranean' },
  { key: 'pot', label: 'Copper pot', name: 'Copper', stand: 'x-onepot' },
  { key: 'board', label: 'Cutting board', name: 'Walnut', stand: 'board-oiling' },
  { key: 'lemon', label: 'Lemon', name: 'Lemon', stand: 'x-fruit' },
  { key: 'basil', label: 'Basil pot', name: 'Basil', stand: 'f-vegetarian' },
  { key: 'garlic', label: 'Garlic', name: 'Clove', stand: 'x-italian' },
];
export const palOf = (key) => PALS.find((p) => p.key === key) || null;

export function palArtName(key, happy = false) {
  const p = palOf(key);
  if (!p) return 'kitchen-assistant';
  if (happy && hasArt(`pal-${key}-happy`)) return `pal-${key}-happy`;
  if (hasArt(`pal-${key}`)) return `pal-${key}`;
  return p.stand;
}

// The Home's profile character. Null before one is picked (callers show the sprig instead).
export function PalArt({ pal, happy = false, size = 30, className = '' }) {
  const { user } = useStore();
  const k = pal ?? user?.avatar;
  if (!palOf(k)) return null;
  return <Art name={palArtName(k, happy)} size={size} className={className} />;
}

// v23.4 (owner): the profile character blinks now and then. A closed-eyes frame shows for an instant over the
// open-eyes one. It uses pal-<key>-blink.webp when present, else the happy frame (its eyes are closed too).
export function PalBlink({ size = 34, className = '' }) {
  const { user } = useStore();
  const k = user?.avatar;
  if (!palOf(k)) return null;
  const closed = hasArt(`pal-${k}-blink`) ? `pal-${k}-blink` : palArtName(k, true);
  return (
    <span className={'pal-blink ' + className} style={{ width: size, height: size }}>
      <Art name={palArtName(k)} size={size} />
      <Art name={closed} size={size} className="pal-closed" />
    </span>
  );
}

export function AvatarPicker({ value, onChange }) {
  return (
    <div className="pal-grid" role="radiogroup" aria-label="Profile picture">
      {PALS.map((p) => (
        <button key={p.key} type="button" role="radio" aria-checked={value === p.key} aria-label={p.label}
          className={'pal-opt' + (value === p.key ? ' is-on' : '')} onClick={() => onChange(p.key)}>
          <PalArt pal={p.key} happy={value === p.key} size={60} />
        </button>
      ))}
    </div>
  );
}

const clean = (t) => (t || '').replace(/[^\p{L} '.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20);
export const cleanPerson = clean;
// "The Rivera Kitchen". Family names that already end in "s" stay as typed.
export const kitchenName = (user) => (clean(user?.family) ? `The ${clean(user.family)} Kitchen` : null);

export function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}
