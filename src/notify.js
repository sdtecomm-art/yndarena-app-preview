// Push notifications (v14, 2026-12-06): the full catalog, and the planner that turns a Home's own data into the
// next two weeks of notifications, with the house rules applied. The same rules are meant to run on the server
// that sends real pushes (APNs for iPhone, FCM for Android/Samsung). In this preview nothing is sent from a server:
// the list is computed and shown, and “Send a test” shows one real notification on this device if allowed.
import { iso, fromIso, DAY, fmtShort, careStatus, oilPending, giftInfo, giftWho } from './lib.js';
import { byId } from './data/recipes.js';
import { rhythm, RHYTHM_GOAL } from './rhythm.js';
import { host } from './gatherings/sim.js';
import { startInstant } from './gatherings/model.js';

export const CATEGORIES = [
  { id: 'cook', label: 'Dinners', sub: 'Tonight’s dinner, and planning on Sundays' },
  { id: 'care', label: 'Board care', sub: 'Water test due, oil pending' },
  { id: 'gifts', label: 'Gift dates', sub: '21 and 10 days before' },
  { id: 'gatherings', label: 'Gatherings', sub: 'Who is bringing what, and the day before' },
];

// The catalog: every push the app can send, when, and its words. Copy is short, specific, never guilt.
export const CATALOG = [
  { id: 'plan-week', cat: 'cook', when: 'Sunday 10:00, if next week has no plan', title: 'Plan the week’s dinners', body: 'Two minutes now, one shopping list for the week.', route: 'cook-setup' },
  { id: 'shop', cat: 'cook', when: 'The day after planning, 11:00, if the list still has items to buy', title: 'Your shopping list is ready', body: '{n} things for {d} dinners, sorted by aisle.', route: 'shopping' },
  { id: 'slow-start', cat: 'cook', when: 'Day of a slow cooker dinner: 9:00 for 8 hours, 13:00 for 4 to 5', title: 'Start the slow cooker', body: '{recipe} needs {slow} on low. About 20 minutes to get it going.', route: 'recipe' },
  { id: 'tonight', cat: 'cook', when: 'Each planned night, 16:30', title: 'Tonight: {recipe}', body: '{mins}{boards}', route: 'recipe' },
  { id: 'prep', cat: 'cook', when: 'The evening before a dinner with prep-ahead steps, 19:30', title: 'Five minutes for tomorrow', body: '{task}', route: 'prep' },
  { id: 'cooked', cat: 'rhythm', when: 'The morning after a planned dinner not marked as cooked, 9:30 (at most twice a week)', title: 'Did you make the {recipe}?', body: 'Mark it as cooked to keep your week.', route: 'recipe' },
  { id: 'keep-week', cat: 'rhythm', when: 'Friday 17:00, if the week is 1 or 2 dinners short and you have a run of weeks', title: 'One dinner keeps your rhythm', body: '{weeks} weeks in a row. {left} more dinner this week counts it.', route: 'cook' },
  { id: 'milestone', cat: 'rhythm', when: 'Right after a week completes 2, 4, 8, 12, 26 or 52 weeks in a row', title: '{weeks} weeks of cooking at home', body: 'A good rhythm. See this week’s dinners.', route: 'cook' },
  { id: 'water-test', cat: 'care', when: 'On the due date, 10:00 (20 days, a month or 45 days after the last test)', title: 'Time for a water test', body: 'A few drops, about 5 seconds. It tells you if the wood needs oil.', route: 'water-test' },
  { id: 'oil-pending', cat: 'care', when: '3 days after a test that soaked in, 18:00, if not oiled yet', title: 'Your boards are asking for oil', body: 'Both faces and all edges, with a clean cloth.', route: 'oil-guide' },
  { id: 'gift-21', cat: 'gifts', when: '21 days before a saved date, 10:00', title: '{who} is in 3 weeks', body: 'Time to choose a gift for their home.', route: 'gifts' },
  { id: 'gift-10', cat: 'gifts', when: '10 days before a saved date, 10:00', title: '{who} is in 10 days', body: 'Still time to order and ship.', route: 'gifts' },
  { id: 'gather-claim', cat: 'gatherings', when: 'Right away, when a guest picks an item', title: '{guest} is bringing {item}', body: '{left} things still needed for {name}.', route: 'gathering' },
  { id: 'gather-24h', cat: 'gatherings', when: '24 hours before the gathering', title: '{name} is tomorrow', body: '{covered} of {total} things covered.', route: 'gathering' },
  { id: 'gather-3h', cat: 'gatherings', when: '3 hours before, only if something is still needed', title: '{left} things still needed', body: '{name} starts at {time}.', route: 'gathering' },
];

// Priority (owner, 2026-12-06: too many notifications annoy, so they are ranked).
// 1 = always worth it: someone depends on it, or it is the heart of the product.
// 2 = on by default, inside the budget (gift dates first, then Sunday planning, then tonight's dinner). 3 = extras, off unless the person turns them on.
// Milestones are never pushed: they show inside the app only.
export const TIER = { 'gather-claim': 1, 'gather-24h': 1, 'gather-3h': 1, 'water-test': 1, 'oil-pending': 1, 'gift-21': 2, 'gift-10': 2, 'plan-week': 2.2, tonight: 2.4, 'slow-start': 2.3, shop: 3, prep: 3, cooked: 3, 'keep-week': 3, milestone: 0 };
export const EXTRAS = [
  ['shop', 'Shopping list ready', 'The day after you plan'],
  ['prep', 'Prep ahead', 'The evening before, when a dinner has something to cut early'],
  ['cooked', 'Did you make it?', 'The morning after, at most twice a week'],
  ['keep-week', 'Keep your rhythm', 'Friday, when one more dinner would count the week'],
];
// Budget: one a day and four a week; gathering notes don't count (another person depends on them).
export const BUDGET = { perDay: 1, perWeek: 4 };

export const DEFAULT_NOTIFY = { asked: false, permission: 'default', cats: { cook: true, rhythm: true, care: true, gifts: true, gatherings: true }, extras: {}, quiet: [21, 8] };
export const notifyOf = (user) => ({ ...DEFAULT_NOTIFY, ...(user.notify || {}), cats: { ...DEFAULT_NOTIFY.cats, ...(user.notify?.cats || {}), rhythm: true }, extras: { ...(user.notify?.extras || {}) } });

// House rules, applied in this order:
// 1. Category off: nothing from it. 2. Quiet hours (21:00 to 8:00): moved to 8:00, or dropped if no longer useful.
// 3. At most 2 a day; time-critical ones (gatherings, tonight) win over the rest. 4. Dinners and rhythm together:
// at most 5 a week. 5. Nothing for a date that has passed.
const at = (date, h, m = 0) => new Date(fromIso(iso(date)).getTime() + (h * 60 + m) * 60000);
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
const PRIORITY = { gatherings: 0, care: 1, cook: 2, gifts: 3, rhythm: 4 };

export function plan(user, today, email, now = Date.now()) {
  const n = notifyOf(user);
  const out = [];
  const add = (id, when, vars = {}, params = {}) => {
    const c = CATALOG.find((x) => x.id === id);
    if (!c || !n.cats[c.cat] || when.getTime() < now) return;
    if (!TIER[id] || (TIER[id] === 3 && !n.extras[id])) return; // milestones never; extras only when chosen
    out.push({ key: `${id}|${when.toISOString()}|${vars.k || ''}`, id, cat: c.cat, at: when, title: fill(c.title, vars), body: fill(c.body, vars), route: c.route, params });
  };
  const horizon = 14;
  const days = Array.from({ length: horizon }, (_, i) => new Date(today.getTime() + i * DAY));

  // Dinners
  const p = user.cook?.plan;
  const planned = new Set((p?.days || []).map((d) => d.date));
  for (const d of days) {
    if (d.getUTCDay() === 0) {
      const nextMon = new Date(d.getTime() + DAY);
      const nextWeek = Array.from({ length: 7 }, (_, i) => iso(new Date(nextMon.getTime() + i * DAY)));
      if (!nextWeek.some((x) => planned.has(x))) add('plan-week', at(d, 10));
    }
  }
  if (p?.days?.length) {
    const have = user.cook.have || {};
    const people = user.cook.prefs?.people || 4;
    const left = new Set();
    for (const day of p.days) { const r = byId(day.id); if (r) for (const [, u, item, aisle] of r.ing) if (aisle !== 'S' && !have[(item + '|' + u).toLowerCase()]) left.add(item); }
    if (p.createdAt && left.size) add('shop', at(new Date(fromIso(p.createdAt).getTime() + DAY), 11), { n: left.size, d: p.days.length });
    for (const day of p.days) {
      const r = byId(day.id); if (!r) continue;
      const date = fromIso(day.date);
      if (r.slow) add('slow-start', at(date, r.slow === '8 h' ? 9 : 13), { recipe: r.name.split(' with ')[0], slow: r.slow, k: day.date }, { id: r.id, people });
      add('tonight', at(date, 16, 30), { recipe: r.name.split(' with ')[0], mins: r.family || !r.time ? '' : r.slow ? 'Slow cooker: it should be on already. ' : `${r.time} min. `, boards: r.family ? 'From your family recipes.' : r.prep.m?.length ? 'Vegetables first, then the Meat & Fish board.' : 'All on the Fruits & Vegetables board.', k: day.date }, { id: r.id, people });
      if (r.ahead?.length) add('prep', at(new Date(date.getTime() - DAY), 19, 30), { task: `${r.ahead[0]} For ${r.name.split(' with ')[0].toLowerCase()}.`, k: day.date });
      const cooked = (user.cook.cooked || []).some((c) => c.date === day.date && c.id === r.id);
      if (!cooked) add('cooked', at(new Date(date.getTime() + DAY), 9, 30), { recipe: r.name.split(' with ')[0].toLowerCase(), k: day.date }, { id: r.id, people });
    }
  }
  // Rhythm
  const rh = rhythm(user, today);
  const fri = days.find((d) => d.getUTCDay() === 5);
  if (fri && rh.streak >= 1 && rh.count < RHYTHM_GOAL && rh.count >= 1) add('keep-week', at(fri, 17), { weeks: rh.streak, left: RHYTHM_GOAL - rh.count });

  // Care
  const care = user.care;
  if (care?.status === 'active') {
    const cs = careStatus(care, today);
    const due = cs.due ? today : cs.next;
    if (due) add('water-test', at(cs.due ? new Date(today.getTime() + (now > at(today, 10).getTime() ? DAY : 0)) : due, 10));
    const oil = oilPending(care);
    if (oil) add('oil-pending', at(new Date(fromIso(oil.at).getTime() + 3 * DAY), 18));
  }
  // Gifts
  for (const g of user.gifts || []) {
    const info = giftInfo(g, today); if (!info.date) continue;
    const who = giftWho(g);
    for (const [id, before] of [['gift-21', 21], ['gift-10', 10]]) add(id, at(new Date(info.date.getTime() - before * DAY), 10), { who, k: g.id });
  }
  // Gatherings (host view)
  if (email) {
    for (const g of host.list(email)) {
      if (g.status !== 'active') continue;
      const start = startInstant(g.startsAt, g.tz);
      const total = g.items.length, covered = g.items.filter((i) => i.status === 'claimed' || i.status === 'host').length;
      const time = new Date(start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: g.tz });
      add('gather-24h', new Date(start - DAY), { name: g.name, covered, total, k: g.id }, { id: g.id });
      if (covered < total) add('gather-3h', new Date(start - 3 * 3600e3), { name: g.name, left: total - covered, time, k: g.id }, { id: g.id });
    }
  }

  // Rules: quiet hours, daily cap, weekly cap for dinners + rhythm
  const [qs, qe] = n.quiet;
  const shifted = out.map((x) => {
    const h = x.at.getUTCHours();
    if (h >= qs || h < qe) {
      if (x.cat === 'gatherings') return x; // the guest timing is the host's choice
      const moved = new Date(fromIso(iso(new Date(x.at.getTime() + (h >= qs ? DAY : 0)))).getTime() + qe * 3600e3);
      return { ...x, at: moved, moved: true };
    }
    return x;
  }).sort((a, b) => a.at - b.at || PRIORITY[a.cat] - PRIORITY[b.cat]);
  // Highest priority claims the budget first, then the earliest. A note that loses is dropped, not moved.
  const ranked = [...shifted].sort((a, b) => TIER[a.id] - TIER[b.id] || a.at - b.at);
  const perDay = {}, perWeek = {}, kept = [], dropped = [];
  const wk = (d) => iso(new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY));
  for (const x of ranked) {
    if (x.cat === 'gatherings') { kept.push(x); continue; }
    const d = iso(x.at), w = wk(x.at);
    if ((perDay[d] || 0) >= BUDGET.perDay) { dropped.push({ ...x, why: 'Already one that day' }); continue; }
    if ((perWeek[w] || 0) >= BUDGET.perWeek) { dropped.push({ ...x, why: 'Already four that week' }); continue; }
    if (x.id === 'cooked' && kept.filter((k) => k.id === 'cooked' && wk(k.at) === w).length >= 2) { dropped.push({ ...x, why: 'At most 2 “Did you make it?” a week' }); continue; }
    perDay[d] = (perDay[d] || 0) + 1; perWeek[w] = (perWeek[w] || 0) + 1; kept.push(x);
  }
  kept.sort((a, b) => a.at - b.at);
  return { kept, dropped };
}

export const whenLabel = (d, today) => {
  const days = Math.round((fromIso(iso(d)) - fromIso(iso(today))) / DAY);
  const h = d.getUTCHours(), m = d.getUTCMinutes();
  const t = `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`;
  return `${days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : fmtShort(d)} · ${t}`;
};
