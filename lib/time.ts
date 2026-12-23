import type { Meal, Period } from "./types";

const DAY = 1440;

/** Current weekday and minute in Malaysia (UTC+8, no daylight saving). */
export function klNow(ms: number = Date.now()): { day: number; minute: number } {
  const d = new Date(ms + 8 * 3600_000);
  return { day: d.getUTCDay(), minute: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export function mealFor(minute: number): Meal {
  if (minute >= 5 * 60 && minute < 10.5 * 60) return "breakfast";
  if (minute >= 10.5 * 60 && minute < 16.5 * 60) return "lunch";
  if (minute >= 16.5 * 60 && minute < 21.5 * 60) return "dinner";
  return "supper";
}

/** Hour and minute of the day, also for closing times past midnight. */
export function hourMinute(minute: number): [number, number] {
  const m = ((minute % DAY) + DAY) % DAY;
  return [Math.floor(m / 60), m % 60];
}

export type OpenStatus =
  | { open: true; allDay: boolean; closes: number; minutesLeft: number }
  | { open: false; opensDay: number | null; opens: number | null };

/** Handles shops that close after midnight by also checking yesterday's hours. */
export function openStatus(hours: Period[][] | null, now: { day: number; minute: number }): OpenStatus {
  if (!hours) return { open: false, opensDay: null, opens: null };
  const yesterday = (now.day + 6) % 7;
  const live = [
    ...hours[now.day].filter((p) => now.minute >= p.open && now.minute < p.close).map((p) => p.close - now.minute),
    ...hours[yesterday].filter((p) => now.minute + DAY < p.close).map((p) => p.close - DAY - now.minute),
  ];
  if (live.length) {
    const minutesLeft = Math.max(...live);
    const allDay = hours[now.day].some((p) => p.open === 0 && p.close === DAY);
    return { open: true, allDay, closes: (now.minute + minutesLeft) % DAY, minutesLeft };
  }
  for (let i = 0; i < 7; i++) {
    const day = (now.day + i) % 7;
    const next = hours[day].filter((p) => i > 0 || p.open > now.minute).sort((a, b) => a.open - b.open)[0];
    if (next) return { open: false, opensDay: day, opens: next.open };
  }
  return { open: false, opensDay: null, opens: null };
}
