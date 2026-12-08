import { tn, tr } from "@/i18n";
import { Check, ChevronLeft, ChevronRight, Coins, Flame, Snowflake } from "lucide-react";
import { useMemo, useState } from "react";
import { addDays, addMonths, daysInMonth, fmtDuration, fromDateStr, monthName, startOfMonth, weekdayMark, type DateStr } from "@/domain/dates";
import { FREEZE_COST, MAX_FREEZES, nextMilestone } from "@/domain/streak";
import { confetti } from "@/lib/celebrate";
import { attempt, toast } from "@/lib/notify";
import { buyStreakFreeze } from "@/store/actions";
import { useData } from "@/store/data";
import { streakInfo } from "@/store/selectors";
import { useUi } from "@/store/ui";
import { useGame } from "@/pages/Rewards";
import { Button, IconButton, Progress, Section, cx } from "./ui";

export function useStreak() {
  const today = useUi((s) => s.today);
  const entries = useData((s) => s.entries);
  const dailyGoalMin = useData((s) => s.settings.dailyGoalMin);
  const frozenDays = useData((s) => s.settings.frozenDays);
  return useMemo(() => streakInfo({ entries, settings: { dailyGoalMin, frozenDays } }, today), [entries, dailyGoalMin, frozenDays, today]);
}

/** Flame with the streak length: lit once today's goal is met, grey while it is still open. */
export function StreakFlame({ size = 16, className }: { size?: number; className?: string }) {
  const st = useStreak();
  return (
    <span className={cx("tabular inline-flex items-center gap-1 font-semibold", className)} title={st.todayDone ? tr("Today's goal is met") : st.atRisk ? tr("Focus today to keep your streak") : undefined}>
      <Flame size={size} className={st.todayDone ? "flame text-warn" : st.current > 0 ? "text-warn/60" : "text-ink-3"} fill={st.todayDone ? "currentColor" : "none"} />
      {st.current}
    </span>
  );
}

const RING = 2 * Math.PI * 34;

function Calendar({ history, today, metDays }: { history: Map<DateStr, string>; today: DateStr; metDays: Set<DateStr> }) {
  const weekStart = useData((s) => s.settings.weekStart);
  const [month, setMonth] = useState(() => startOfMonth(today));
  const y = Number(month.slice(0, 4));
  const m1 = Number(month.slice(5, 7));
  const lead = (fromDateStr(month).getDay() - weekStart + 7) % 7;
  const cells: Array<DateStr | null> = [...Array.from({ length: lead }, () => null), ...Array.from({ length: daysInMonth(y, m1) }, (_, i) => addDays(month, i))];
  const kept = cells.filter((d) => d && (history.get(d) === "met" || history.get(d) === "frozen")).length;
  return (
    <div className="mx-auto w-full max-w-[340px]">
      <div className="mb-2 flex items-center gap-1">
        <IconButton label={tr("Previous month")} onClick={() => setMonth(addMonths(month, -1))}>
          <ChevronLeft size={14} className="rtl:rotate-180" />
        </IconButton>
        <span className="min-w-[110px] text-center text-sm font-medium">{monthName(m1 - 1)} {y}</span>
        <IconButton label={tr("Next month")} disabled={month >= startOfMonth(today)} onClick={() => setMonth(addMonths(month, 1))}>
          <ChevronRight size={14} className="rtl:rotate-180" />
        </IconButton>
        <span className="ms-auto text-xs text-ink-2">{tn(kept, "day")}</span>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="text-2xs font-medium text-ink-3">{weekdayMark((weekStart + i) % 7)}</div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={`x${i}`} />;
          const s = d === today && metDays.has(d) ? "met" : history.get(d);
          const future = d > today;
          return (
            <div
              key={d}
              title={d}
              className={cx(
                "flex aspect-square items-center justify-center rounded-md text-2xs",
                s === "met" && "bg-warn/20 text-warn",
                s === "frozen" && "bg-sky-500/20 text-sky-500",
                s === "missed" && "bg-hover text-ink-3",
                !s && !future && "text-ink-3",
                future && "text-ink-3/50",
                d === today && "ring-1 ring-accent",
              )}
            >
              {s === "met" ? <Flame size={14} fill="currentColor" /> : s === "frozen" ? <Snowflake size={14} /> : Number(d.slice(8))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The full streak card: today's goal, freezes, next milestone and the streak calendar. */
export function StreakCard() {
  const st = useStreak();
  const g = useGame();
  const today = useUi((s) => s.today);
  const freezes = useData((s) => s.settings.streakFreezes);
  const fraction = Math.min(1, st.todaySeconds / st.goalSeconds);
  const leftMin = Math.max(0, Math.ceil((st.goalSeconds - st.todaySeconds) / 60));
  const next = nextMilestone(st.current);
  const canBuy = freezes < MAX_FREEZES && g.tokens >= FREEZE_COST;

  const buy = async () => {
    if (await attempt(buyStreakFreeze)) {
      toast(tr("Streak freeze ready"), tr("It will cover one missed day automatically."), "ok");
      confetti("small");
    }
  };

  return (
    <Section title={tr("Streak")} action={<span className="text-xs text-ink-2">{tr("Daily goal: {0} min of focus", Math.round(st.goalSeconds / 60))}</span>}>
      <div className="grid gap-5 px-4 py-4 md:grid-cols-[1fr_1fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative h-[84px] w-[84px] shrink-0">
              <svg viewBox="0 0 84 84" className="-rotate-90" aria-hidden>
                <circle cx="42" cy="42" r="34" fill="none" stroke="rgb(var(--hover))" strokeWidth="7" />
                <circle cx="42" cy="42" r="34" fill="none" stroke="rgb(var(--warn))" strokeWidth="7" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * (1 - fraction)} style={{ transition: "stroke-dashoffset 600ms ease-out" }} />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <Flame size={34} className={st.todayDone ? "flame text-warn" : "text-ink-3"} fill={st.todayDone ? "currentColor" : "none"} />
              </div>
            </div>
            <div className="min-w-0">
              <div key={st.current} className="bump tabular text-[34px] font-bold leading-none">
                {st.current} <span className="text-base font-semibold text-ink-2">{tr("day streak")}</span>
              </div>
              <div className={cx("mt-1 text-sm", st.todayDone ? "text-ok" : st.atRisk ? "text-warn" : "text-ink-2")}>
                {st.todayDone ? (
                  <span className="inline-flex items-center gap-1"><Check size={14} strokeWidth={3} /> {tr("Today's goal met")}</span>
                ) : st.atRisk ? (
                  tr("{0} min left today to keep your streak", leftMin)
                ) : (
                  tr("Focus {0} min today to start a streak", leftMin)
                )}
              </div>
              <div className="tabular mt-0.5 text-xs text-ink-3">{fmtDuration(st.todaySeconds)} {tr("today")} · {tr("best {0} d", st.longest)}</div>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-ink-2">{tr("Next milestone")}: <span className="font-medium text-ink">{tn(next, "day")}</span></span>
              <span className="tabular text-ink-2">{st.current}/{next}</span>
            </div>
            <Progress value={st.current / next} tone="warn" className="mt-1.5 !h-2" />
          </div>

          <div className="flex items-center gap-3 rounded-md border border-line bg-raised px-3 py-2.5">
            <div className="flex gap-1">
              {Array.from({ length: MAX_FREEZES }, (_, i) => (
                <span key={i} className={cx("flex h-8 w-8 items-center justify-center rounded-full", i < freezes ? "bg-sky-500/20 text-sky-500" : "bg-hover text-ink-3")}>
                  <Snowflake size={16} />
                </span>
              ))}
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <div className="font-medium">{tr("Streak freezes")}: {freezes}/{MAX_FREEZES}</div>
              <div className="text-ink-3">{tr("A freeze covers a missed day so the streak survives.")}</div>
            </div>
            <Button size="sm" variant={canBuy ? "primary" : "secondary"} disabled={!canBuy} onClick={() => void buy()} title={freezes >= MAX_FREEZES ? tr("You can hold at most {0} streak freezes", MAX_FREEZES) : undefined}>
              <span className="inline-flex items-center gap-1">{tr("Buy")} · <Coins size={12} /> {FREEZE_COST}</span>
            </Button>
          </div>
        </div>
        <Calendar history={st.history} today={today} metDays={st.metDays} />
      </div>
    </Section>
  );
}
