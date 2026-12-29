export interface Activity {
  sessions: number;
  pages: number;
  milliseconds: number;
}
export interface Habits {
  start: string;
  end: string;
  calendar: { date: string; activity: Activity }[];
  hours: { weekday: number; hour: number; activity: Activity }[];
  streak: number;
  longest: number;
  summary: {
    count: number;
    meanTime: number;
    medianTime: number;
    meanPages: number;
    medianPages: number;
    histogram: number[];
  };
}
export interface Entry {
  bookId: string;
  title: string;
  start: number;
  end: number;
  pages: number;
  continued: boolean;
  continues: boolean;
}
export const weekdays = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export const parts = ["Nacht", "Morgen", "Mittag", "Nachmittag", "Abend"];
const boundaries = [0, 5, 11, 14, 18, 24];
export function matrix(
  hours: Habits["hours"],
  metric: keyof Activity,
  byHour: boolean,
) {
  const n = byHour ? 24 : parts.length;
  const rows = weekdays.map(() => Array<number>(n).fill(0));
  for (const item of hours) {
    const column = byHour
      ? item.hour
      : boundaries.findIndex((v) => v > item.hour) - 1;
    rows[item.weekday][column] += item.activity[metric];
  }
  const labels = Array.from({ length: n }, (_, i) =>
    byHour ? String(i).padStart(2, "0") : parts[i],
  );
  const ranges = labels.map((_, i) =>
    byHour
      ? i + "–" + (i + 1) + " Uhr"
      : boundaries[i] + "–" + boundaries[i + 1] + " Uhr",
  );
  const totals = rows.map((row) => row.reduce((a, b) => a + b, 0));
  const columns = labels.map((_, i) =>
    rows.reduce((sum, row) => sum + row[i], 0),
  );
  const max = Math.max(...rows.flat());
  return {
    labels,
    ranges,
    rows,
    totals,
    columns,
    max,
    columnMax: Math.max(...columns),
  };
}

export function monthGrid(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return {
    name: first.toLocaleString("de-DE", { month: "long", timeZone: "UTC" }),
    offset,
    days: Array.from({ length: count }, (_, i) =>
      new Date(Date.UTC(year, month, i + 1)).toISOString().slice(0, 10),
    ),
  };
}
