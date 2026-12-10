// Pure helpers: dates, care schedule and gift dates.

export const uid = (p = 'id') => p + '-' + Math.random().toString(36).slice(2, 9);
export const pad4 = (n) => String(n).padStart(4, '0');

// ---------- Dates ----------
export const DAY = 86400000;
export function todayDate(offsetDays = 0) {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) + offsetDays * DAY);
}
export const iso = (d) => d.toISOString().slice(0, 10);
export const fromIso = (s) => new Date(s + 'T00:00:00Z');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
export const fmtDate = (d, withYear = false) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}${withYear ? ', ' + d.getUTCFullYear() : ''}`;
export const fmtShort = (d) => `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
export const daysBetween = (a, b) => Math.round((b - a) / DAY);
export { MONTHS };

// Care plan (2026-10-30, owner update): reminders to CHECK the boards, set by how often they are used.
// v18.1 (2026-12-08, owner): aligned with Yndarena's printed care guide (Frequent every 20 days, Regular 30 to 40,
// Occasional 45 to 60). The reminder lands at the start of each window: Frequent 20 days, Regular one calendar
// month, Occasional 45 days. These are guides; the water test decides whether to oil.
// The plan repeats while reminders are on; there is no last check. It counts from the day the boards came home,
// then from the last real care: a water test, or the day the boards were oiled. Opening the app never moves it.
export const CARE_USAGE = {
  frequent: { label: 'Frequent', hint: 'about every 20 days', days: 20 },
  regular: { label: 'Regular', hint: 'about every 30 to 40 days', months: 1 },
  occasional: { label: 'Occasional', hint: 'about every 45 to 60 days', days: 45 },
};
// v24 (owner): the Home can also set its own number of days instead of the test result.
export const usageOf = (care) => (care?.usage === 'custom' && care.customDays ? 'custom' : CARE_USAGE[care?.usage] ? care.usage : 'regular');
export const usageInfo = (care) => {
  const u = usageOf(care);
  return u === 'custom' ? { label: 'Your own', hint: `every ${care.customDays} days`, days: care.customDays } : CARE_USAGE[u];
};
export const usageLine = (care) => { const u = usageInfo(care); return usageOf(care) === 'custom' ? `A water test ${u.hint}` : `${u.label} use · ${u.hint}`; };

// Adds one calendar month and keeps the last day of a short month (Jan 31 -> Feb 28 or 29).
export function addMonthClamped(d, n = 1) {
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + n, day = d.getUTCDate();
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(day, last)));
}
export function addUsageInterval(d, usage, care) {
  const u = usage === 'custom' && care?.customDays ? { days: care.customDays } : CARE_USAGE[usage] || CARE_USAGE.regular;
  return u.months ? addMonthClamped(d, u.months) : new Date(d.getTime() + u.days * DAY);
}

// The care event that starts the current cycle: the latest water test or oiling, else the arrival date.
export function careReference(care) {
  let ref = care.startedAt ? fromIso(care.startedAt) : null, kind = 'arrival';
  for (const c of care.checks || []) {
    for (const [at, k] of [[c.at, 'check'], [c.oiledAt, 'oiled']]) {
      if (!at) continue;
      const d = fromIso(at);
      if (!ref || d > ref) { ref = d; kind = k; }
    }
  }
  return { ref, kind };
}

// v25.1 (owner): each board keeps its own date from the test ranking. A water test or oiling counts for a board when
// it names that board, or names none (it was for the whole set). Returns null before the test is taken.
export function boardDates(care) {
  const t = care?.test;
  if (!t?.boards?.length) return null;
  const custom = usageOf(care) === 'custom';
  return t.boards.map(({ b, tier }, i) => {
    const { ref, kind } = careReference({ ...care, checks: (care.checks || []).filter((c) => !c.boards || c.boards.includes(b)) });
    return { b, i, tier, ref, kind, next: ref ? addUsageInterval(ref, custom ? 'custom' : tier, care) : null };
  });
}

export function careStatus(care, today) {
  const usage = usageOf(care);
  let { ref, kind } = careReference(care);
  let next = ref ? addUsageInterval(ref, usage, care) : null;
  // With the test taken, the reminder is the earliest board.
  const bd = boardDates(care)?.filter((x) => x.next).sort((a, b) => a.next - b.next)[0];
  if (bd) ({ ref, kind, next } = bd);
  const recorded = (care.checks || []).length;
  // A date in the past means one check is due now: never a pile of missed reminders.
  const due = !!next && next <= today;
  return { usage, ref, refKind: kind, next, due, overdueDays: due ? daysBetween(next, today) : 0, recorded };
}

// The most recent water test said "oil" and the Home hasn't confirmed oiling yet. Never assumed done.
export function oilPending(care) {
  if (care.status !== 'active' || !care.checks.length) return null;
  const last = [...care.checks].sort((a, b) => (a.at < b.at ? -1 : 1)).pop();
  return last.result === 'soaks' && !last.oiled ? last : null;
}

// Gift dates, same rules as the existing system: reminders 21 and 10 days ahead.
export const OCCASION_TYPES = ['Birthday', 'Anniversary', 'Housewarming', 'Wedding', 'Holiday', 'Other'];
export function nextOccurrence(g, today) {
  const [m, d] = g.md.split('-').map(Number);
  if (g.y) {
    const t = new Date(Date.UTC(g.y, m - 1, d));
    return t >= today ? t : null;
  }
  const make = (y) => {
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    if (m === 2 && d === 29 && !leap) return new Date(Date.UTC(y, 2, 1));
    return new Date(Date.UTC(y, m - 1, d));
  };
  const y = today.getUTCFullYear();
  const t = make(y);
  return t >= today ? t : make(y + 1);
}
export function giftInfo(g, today) {
  const date = nextOccurrence(g, today);
  if (!date) return { date: null, days: null, stage: null };
  const days = daysBetween(today, date);
  const stage = days < 0 || days > 21 ? null : days >= 11 ? 21 : 10;
  const first = new Date(date.getTime() - 21 * DAY), second = new Date(date.getTime() - 10 * DAY);
  // A date added inside a window gets that stage's reminder on the next daily run, never a late first one.
  const added = g.addedAt ? fromIso(g.addedAt) : null;
  let sentOn = null;
  if (stage) { const due = stage === 21 ? first : second; sentOn = added && added > due ? added : due; }
  return { date, days, stage, first, second, sentOn };
}
// Reminder channels chosen for each date. Dates saved before this choice existed keep what the original system did:
// email. Push and email are separate; when both are on, each reminder goes once to each channel.
export const giftChannels = (g) => ({ push: !!g.channels?.push, email: g.channels ? !!g.channels.email : true });
export function giftChannelText(g) {
  const c = giftChannels(g);
  return c.push && c.email ? 'Push + email' : c.push ? 'Push' : 'Email';
}

export function giftWho(g) {
  if (g.occasion === 'Other') return `The day you set aside for ${g.name}`;
  return `${g.name}’s ${g.occasion.toLowerCase()}`;
}
export function whenText(days) {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}
