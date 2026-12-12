// Achievements (v16, 2026-12-06): the moments the app celebrates, all from what the Home really did.
// Quiet by design: one celebration at a time, never for something the app can't see.
import { rhythm, MILESTONES } from './rhythm.js';
import { host } from './gatherings/sim.js';
import { startInstant } from './gatherings/model.js';
import { byId } from './data/recipes.js';

// tier: 'small' a soft chime, 'big' a fuller one with the rosemary laurel, 'grand' the year.
export const ACHIEVEMENTS = {
  // v26 (owner): the first meal cooked, and each recipe made for the first time, as in ReciMe. Our own words.
  'cooked-first': { group: 'Cooking', title: 'Beautifully done', sub: 'Your first meal cooked with Yndarena.', icon: 'cook', tier: 'big' },
  recipe: { group: 'Cooking', title: 'New in your kitchen', sub: 'You made this recipe for the first time.', icon: 'cook', tier: 'small' },
  week: { group: 'Weekly rhythm', title: 'This week counts', sub: 'A meal cooked at home this week.', icon: 'cook', tier: 'small' },
  'weeks-2': { group: 'Weekly rhythm', title: 'Two weeks in a row', sub: 'Cooking at home, two weeks running.', badge: '2', tier: 'small' },
  'weeks-4': { group: 'Weekly rhythm', title: 'Four weeks of cooking at home', sub: 'A month of meals around your table.', badge: '4', tier: 'big' },
  'weeks-8': { group: 'Weekly rhythm', title: 'Eight weeks in a row', sub: 'Cooking at home is part of your week now.', badge: '8', tier: 'big' },
  'weeks-12': { group: 'Weekly rhythm', title: 'Twelve weeks in a row', sub: 'A whole season of cooking at home.', badge: '12', tier: 'big' },
  'weeks-26': { group: 'Weekly rhythm', title: 'Half a year at your table', sub: 'Twenty-six weeks in a row.', badge: '26', tier: 'big' },
  'weeks-52': { group: 'Weekly rhythm', title: 'A year of cooking at home', sub: 'Fifty-two weeks in a row.', badge: '52', tier: 'grand' },
  'family-first': { group: 'Family recipes', title: 'Your first family recipe', sub: 'Saved as it was written. Now it can join your week.', icon: 'note', tier: 'small' },
  'water-first': { group: 'Board care', title: 'Your first water test', sub: 'Now you know what your boards need.', icon: 'drop', tier: 'small' },
  oiled: { group: 'Board care', title: 'Your boards are oiled', sub: 'Both faces and all edges. They’ll thank you.', icon: 'hand', tier: 'small' },
  'care-3': { group: 'Board care', title: 'Three water tests', sub: 'Boards cared for, test after test.', icon: 'drop', tier: 'big' }, // reward (20% off the oil) waits for the oil listing
  'gathering-first': { group: 'Gatherings', title: 'Your first gathering', sub: 'Everyone brought something to your table.', icon: 'people', tier: 'big' },
  'gift-first': { group: 'Gift dates', title: 'A date to remember', sub: 'We’ll remind you 21 and 10 days before.', icon: 'gift', tier: 'small' },
};

// What the Home qualifies for right now. Keys are stable, so each one is celebrated once
// (the weekly one once per week).
export function qualified(user, today, email) {
  const out = [];
  const r = rhythm(user, today);
  if (r.met) out.push('week:' + r.weekStart);
  for (const m of MILESTONES) if (r.streak >= m) out.push('weeks-' + m);
  if ((user.cook?.family || []).length) out.push('family-first');
  const cooked = user.cook?.cooked || [];
  if (cooked.length) out.push('cooked-first');
  for (const id of new Set(cooked.map((c) => c.id))) out.push('recipe:' + id);
  const checks = user.care?.checks || [];
  if (checks.length >= 1) out.push('water-first');
  if (checks.length >= 3) out.push('care-3');
  if (checks.some((c) => c.oiled)) out.push('oiled');
  if ((user.gifts || []).length) out.push('gift-first');
  if (email) {
    const hosted = host.list(email).some((g) => g.status === 'active' && startInstant(g.startsAt, g.tz) < Date.now() && g.items.some((i) => i.claim && i.claim.source === 'guest'));
    if (hosted) out.push('gathering-first');
  }
  return out;
}
// The order the preview and the showcase video play them in.
export const SHOWCASE = ['cooked-first', 'water-first', 'oiled', 'gift-first', 'family-first', 'week', 'weeks-4', 'care-3', 'gathering-first', 'weeks-52'];
export const achievementOf = (key) => {
  const [k, id] = key.split(':');
  const a = ACHIEVEMENTS[k];
  if (k !== 'recipe') return a;
  const r = byId(id);
  return { ...a, sub: r ? `You made ${r.name} for the first time.` : a.sub };
};
