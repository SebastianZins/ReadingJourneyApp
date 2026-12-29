import type { Goals, Profile } from "./profile.model";
import type { Habits } from "./habits.model";
export interface Point {
  pages: number;
  milliseconds: number;
  speed: number | null;
  books: number;
}
interface ReadingRecord extends Omit<Point, "books"> {
  title: string | null;
  date: string;
}
interface RecordsSet {
  pages: ReadingRecord | null;
  milliseconds: ReadingRecord | null;
  speed: ReadingRecord | null;
}
export interface Period {
  profile: Profile;
  habits: Habits | null;
  total: Point;
  finished: number;
  titles: number;
  untracked: number;
  unknownLengths: number;
  firstYear: number;
  firstMonth: number | null;
  perReadingDay: number | null;
  perCalendarDay: number | null;
  points: Point[];
  sessions: RecordsSet;
  days: RecordsSet;
}
export interface StatisticsResult {
  goals: Goals | null;
  current: Period;
  previous: Period | null;
}
const formatter = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
export function number(value: number) {
  return value > 0 && value < 0.005 ? "< 0,01" : formatter.format(value);
}
export function compact(value: number) {
  const suffix = ["", "k", " Mio.", " Mrd.", " Bio."];
  let i = 0;
  while (value >= 1000 && i < suffix.length - 1) {
    value /= 1000;
    i++;
  }
  return number(value) + suffix[i];
}
const minute = 60000,
  hour = 60 * minute,
  day = 24 * hour;
const units = [minute, hour, day, 7 * day, 30 * day, 365 * day];
export function autoUnit(ms: number) {
  return [hour, 72 * hour, 14 * day, 30 * day, 365 * day].filter((t) => ms >= t)
    .length;
}
export function duration(ms: number, i = autoUnit(ms)) {
  const amount = ms / units[i];
  const names =
    amount === 1
      ? ["Minute", "Stunde", "Tag", "Woche", "Monat", "Jahr"]
      : ["Minuten", "Stunden", "Tage", "Wochen", "Monate", "Jahre"];
  return number(amount) + " " + names[i];
}
export function series(
  points: Point[],
  metric: keyof Point,
  cumulative: boolean,
  divisor = 1,
) {
  let sum = 0;
  return points.map((p) => {
    const v = p[metric];
    if (v == null) return null;
    sum += v;
    return (cumulative && metric !== "speed" ? sum : v) / divisor;
  });
}
