/**
 * Daily-goal streaks, in the spirit of language-learning apps: a day counts
 * once its focus time reaches the daily goal, a streak freeze can cover a
 * missed day, and an empty *today* never breaks the streak (the day is not
 * over yet).
 */
import { addDays, type DateStr } from "./dates";

export type StreakDay = "met" | "frozen" | "missed";

export interface StreakState {
  /** consecutive kept days ending today (or yesterday, when today is not done yet); frozen days keep it alive but do not add to it */
  current: number;
  longest: number;
  todayDone: boolean;
  /** a live streak that ends tonight unless today's goal is met */
  atRisk: boolean;
  /** status of every day from the first met day up to yesterday, and today when met */
  history: Map<DateStr, StreakDay>;
}

export const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365] as const;
export const FREEZE_COST = 30;
export const MAX_FREEZES = 2;

export const nextMilestone = (n: number): number => MILESTONES.find((m) => m > n) ?? Math.ceil((n + 1) / 100) * 100;

export function goalMetDays(focusByDay: Map<DateStr, number>, goalSeconds: number): Set<DateStr> {
  const out = new Set<DateStr>();
  const goal = Math.max(1, goalSeconds);
  for (const [d, s] of focusByDay) if (s >= goal) out.add(d);
  return out;
}

export function streakState({ metDays, frozenDays, today }: { metDays: Set<DateStr>; frozenDays: Iterable<DateStr>; today: DateStr }): StreakState {
  const frozen = new Set(frozenDays);
  const history = new Map<DateStr, StreakDay>();
  const first = [...metDays].filter((d) => d <= today).sort()[0];
  let longest = 0;
  let run = 0;
  if (first) {
    for (let d = first; d <= today; d = addDays(d, 1)) {
      if (metDays.has(d)) {
        history.set(d, "met");
        run++;
      } else if (frozen.has(d)) {
        history.set(d, "frozen");
      } else if (d !== today) {
        history.set(d, "missed");
        run = 0;
      }
      longest = Math.max(longest, run);
    }
  }
  const todayDone = metDays.has(today);
  // Walk back from today: met days add, frozen days bridge, anything else ends it.
  let current = 0;
  for (let d = todayDone ? today : addDays(today, -1); ; d = addDays(d, -1)) {
    const s = history.get(d);
    if (s === "met") current++;
    else if (s !== "frozen") break;
  }
  return { current, longest, todayDone, atRisk: current > 0 && !todayDone, history };
}

/**
 * Past days (oldest first, never today) that freezes should cover so the
 * streak survives: the run of missed days directly before today, provided a
 * streak was alive before them and there are enough freezes for all of them.
 */
export function missedDaysToFreeze({ metDays, frozenDays, today, freezes }: { metDays: Set<DateStr>; frozenDays: Iterable<DateStr>; today: DateStr; freezes: number }): DateStr[] {
  if (freezes <= 0) return [];
  const frozen = new Set(frozenDays);
  const gap: DateStr[] = [];
  let d = addDays(today, -1);
  for (let i = 0; i < 30 && !metDays.has(d) && !frozen.has(d); i++, d = addDays(d, -1)) gap.push(d);
  if (!gap.length || gap.length > freezes) return [];
  // `d` is now the first day before the gap: the streak must have been alive there.
  if (!metDays.has(d) && !frozen.has(d)) return [];
  return gap.reverse();
}
