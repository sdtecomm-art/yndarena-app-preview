// Weekly rhythm (v14, 2026-12-06): what brings people back every week.
// v22 (2026-12-09, owner): one meal a week keeps the rhythm, any meal type: realistic for every household.
// A week counts when at least RHYTHM_GOAL meals were cooked in it (the person taps “Cooked it”; the app can't
// check, so it is their word). Weeks run Monday to Sunday. The streak is the run of counted weeks ending this
// week (if it already counts) or last week (this week is still open). Nothing here is daily: a premium kitchen
// brand shouldn't nag every night.
import { iso, fromIso, DAY } from './lib.js';

export const RHYTHM_GOAL = 1;
export const MILESTONES = [2, 4, 8, 12, 26, 52];

export const weekStart = (d) => { const day = d.getUTCDay(); return new Date(d.getTime() - ((day + 6) % 7) * DAY); };
export const weekKey = (d) => iso(weekStart(d));

export const cookedLog = (user) => user.cook?.cooked || [];
export const cookedOn = (user, date, id) => cookedLog(user).some((c) => c.date === date && (!id || c.id === id));

export function rhythm(user, today) {
  const per = {};
  for (const c of cookedLog(user)) { const k = weekKey(fromIso(c.date)); per[k] = (per[k] || 0) + 1; }
  const thisWeek = weekKey(today);
  const count = per[thisWeek] || 0;
  let streak = 0;
  let w = weekStart(today);
  if (count < RHYTHM_GOAL) w = new Date(w.getTime() - 7 * DAY); // this week is still open
  while ((per[iso(w)] || 0) >= RHYTHM_GOAL) { streak += 1; w = new Date(w.getTime() - 7 * DAY); }
  const total = cookedLog(user).length;
  const next = MILESTONES.find((m) => m > streak) || null;
  return { count, goal: RHYTHM_GOAL, streak, total, met: count >= RHYTHM_GOAL, next, weekStart: thisWeek };
}

// Words for the rhythm, in the brand's voice: plain, no fireworks.
export function rhythmLine(r) {
  if (!r.total) return null;
  const week = r.count ? `${r.count} cooked this week` : 'Nothing cooked yet this week';
  return r.streak >= 2 ? `${week} · ${r.streak} weeks in a row` : week;
}
