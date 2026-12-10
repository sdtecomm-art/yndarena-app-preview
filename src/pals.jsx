// v23 (owner, 2026-12-10): each Home picks a small kitchen companion for its assistant, so the app feels like
// theirs and not like a number. Six 3D kitchen objects in the Yndarena style. Their art goes in
// src/assets/3d as pal-<key>.webp and pal-<key>-happy.webp; until it arrives, a close 3D symbol stands in.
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

// The Home's companion, or the generic assistant symbol before one is picked.
export function PalArt({ pal, happy = false, size = 30, className = '' }) {
  const { user } = useStore();
  return <Art name={palArtName(pal ?? user?.helper?.pal, happy)} size={size} className={className} />;
}

const clean = (t) => (t || '').replace(/[^\p{L} '.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20);
export const cleanPerson = clean;
// "The Rivera Kitchen". Family names that already end in "s" stay as typed.
export const kitchenName = (user) => (clean(user?.family) ? `The ${clean(user.family)} Kitchen` : null);

export function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}
