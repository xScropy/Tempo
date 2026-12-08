import { BarChart3, BookOpen, CalendarDays, CheckSquare, Folder, Inbox, LayoutDashboard, Repeat2, Settings, Target, Timer, Trophy, Users } from "lucide-react";
import type { CSSProperties } from "react";
import type { Page } from "@/store/ui";

/** Icon for each page; its colour comes from the `--tab-<page>` CSS variable. */
export const PAGE_ICON: Record<Page, typeof Inbox> = {
  dashboard: LayoutDashboard, inbox: Inbox, tasks: CheckSquare, projects: Folder, calendar: CalendarDays, focus: Timer,
  habits: Repeat2, goals: Target, analytics: BarChart3, rewards: Trophy, journal: BookOpen, friends: Users, settings: Settings,
};

/** Sets `--tab` to the page's colour so `.page-header`, `.tab-chip` and inline `rgb(var(--tab))` pick it up. */
export const tabVar = (page: Page): CSSProperties => ({ ["--tab" as string]: `var(--tab-${page})` });
