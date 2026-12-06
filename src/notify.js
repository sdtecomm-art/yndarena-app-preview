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
  { id: 'cook', label: 'Dinners', sub: 'Planning, tonight’s dinner, prep ahead' },
  { id: 'rhythm', label: 'Your weekly rhythm', sub: 'When a dinner or two keeps your weeks going' },
  { id: 'care', label: 'Board care', sub: 'Water test due, oil pending' },
  { id: 'gifts', label: 'Gift dates', sub: '21 and 10 days before' },
  { id: 'gatherings', label: 'Gatherings', sub: 'Who is bringing what, and the day before' },
];

// The catalog: every push the app can send, when, and its words. Copy is short, specific, never guilt.
export const CATALOG = [
  { id: 'plan-week', cat: 'cook', when: 'Sunday 10:00, if next week has no plan', title: 'Plan the week’s dinners', body: 'Two minutes now, one shopping list for the week.', route: 'cook-setup' },
  { id: 'shop', cat: 'cook', when: 'The day after planning, 11:00, if the list still has items to buy', title: 'Your shopping list is ready', body: '{n} things for {d} dinners, sorted by aisle.', route: 'shopping' },
  { id: 'tonight', cat: 'cook', when: 'Each planned night, 16:30', title: 'Tonight: {recipe}', body: '{time} min. {boards}', route: 'recipe' },
  { id: 'prep', cat: 'cook', when: 'The evening before a dinner with prep-ahead steps, 19:30', title: 'Five minutes for tomorrow', body: '{task}', route: 'prep' },
  { id: 'cooked', cat: 'rhythm', when: 'The morning after a planned dinner not marked as cooked, 9:30 (at most twice a week)', title: 'Did you make the {recipe}?', body: 'Mark it as cooked to keep your week.', route: 'recipe' },
  { id: 'keep-week', cat: 'rhythm', when: 'Friday 17:00, if the week is 1 or 2 dinners short and you have a run of weeks', title: 'One dinner keeps your rhythm', body: '{weeks} weeks in a row. {left} more dinner this week counts it.', route: 'cook' },
  { id: 'milestone', cat: 'rhythm', when: 'Right after a week completes 2, 4, 8, 12, 26 or 52 weeks in a row', title: '{weeks} weeks of cooking at home', body: 'A good rhythm. See this week’s dinners.', route: 'cook' },
  { id: 'water-test', cat: 'care', when: 'On the due date, 10:00 (14 days, a month or 6 weeks after the last test)', title: 'Time for a water test', body: 'A few drops, about 5 seconds. It tells you if the wood needs oil.', route: 'water-test' },
  { id: 'oil-pending', cat: 'care', when: '3 days after a test that soaked in, 18:00, if not oiled yet', title: 'Your boards are asking for oil', body: 'Both faces and all edges, with the oil applicator.', route: 'oil-guide' },
  { id: 'gift-21', cat: 'gifts', when: '21 days before a saved date, 10:00', title: '{who} is in 3 weeks', body: 'Time to choose a gift for their home.', route: 'gifts' },
  { id: 'gift-10', cat: 'gifts', when: '10 days before a saved date, 10:00', title: '{who} is in 10 days', body: 'Still time to order and ship.', route: 'gifts' },
  { id: 'gather-claim', cat: 'gatherings', when: 'Right away, when a guest picks an item', title: '{guest} is bringing {item}', body: '{left} things still needed for {name}.', route: 'gathering' },
  { id: 'gather-24h', cat: 'gatherings', when: '24 hours before the gathering', title: '{name} is tomorrow', body: '{covered} of {total} things covered.', route: 'gathering' },
  { id: 'gather-3h', cat: 'gatherings', when: '3 hours before, only if something is still needed', title: '{left} things still needed', body: '{name} starts at {time}.', route: 'gathering' },
];

export const DEFAULT_NOTIFY = { asked: false, permission: 'default', cats: { cook: true, rhythm: true, care: true, gifts: true, gatherings: true }, quiet: [21, 8] };
export const notifyOf = (user) => ({ ...DEFAULT_NOTIFY, ...(user.notify || {}), cats: { ...DEFAULT_NOTIFY.cats, ...(user.notify?.cats || {}) } });

// House rules, applied in this order:
// 1. Category off: nothing from it. 2. Quiet hours (21:00 to 8:00): moved to 8:00, or dropped if no longer useful.
// 3. At most 2 a day; time-critical ones (gatherings, tonight) win over the rest. 4. Dinners and rhythm together:
// at most 5 a week. 5. Nothing for a date that has passed.
const at = (date, h, m = 0) => new Date(fromIso(iso(date)).getTime() + (h * 60 + m) * 60000);
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
const PRIORITY = { gatherings: 0, care: 2, gifts: 3, cook: 1, rhythm: 4 };

export function plan(user, today, email, now = Date.now()) {
  const n = notifyOf(user);
  const out = [];
  const add = (id, when, vars = {}, params = {}) => {
    const c = CATALOG.find((x) => x.id === id);
    if (!c || !n.cats[c.cat] || when.getTime() < now) return;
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
      add('tonight', at(date, 16, 30), { recipe: r.name.split(' with ')[0], time: r.time, boards: r.prep.m?.length ? 'Vegetables first, then the Meat & Fish board.' : 'All on the Fruits & Vegetables board.', k: day.date }, { id: r.id, people });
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
  const perDay = {}, perWeek = {}, kept = [], dropped = [];
  for (const x of shifted) {
    const d = iso(x.at), w = iso(new Date(x.at.getTime() - ((x.at.getUTCDay() + 6) % 7) * DAY));
    const dayList = perDay[d] || (perDay[d] = []);
    if (dayList.length >= 2 && x.cat !== 'gatherings') { dropped.push({ ...x, why: 'More than 2 that day' }); continue; }
    if (x.cat === 'cook' || x.cat === 'rhythm') {
      perWeek[w] = (perWeek[w] || 0) + 1;
      if (perWeek[w] > 5) { dropped.push({ ...x, why: 'More than 5 dinner notes that week' }); continue; }
    }
    if (x.id === 'cooked' && kept.filter((k) => k.id === 'cooked' && iso(new Date(k.at.getTime() - ((k.at.getUTCDay() + 6) % 7) * DAY)) === w).length >= 2) { dropped.push({ ...x, why: 'At most 2 “Did you make it?” a week' }); continue; }
    dayList.push(x); kept.push(x);
  }
  return { kept, dropped };
}

export const whenLabel = (d, today) => {
  const days = Math.round((fromIso(iso(d)) - fromIso(iso(today))) / DAY);
  const t = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return `${days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : fmtShort(d)} · ${t}`;
};
