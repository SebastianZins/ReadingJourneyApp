import { number, type Period } from "./metrics";
export interface Share {
  name: string;
  titles: number;
  books: number;
  pages: number;
  milliseconds: number;
}
export type Weight = Exclude<keyof Share, "name">;
export interface Highlight {
  id: string;
  title: string;
  pages: number;
  readings: number;
}
export interface Profile {
  genres: { total: Share; children: Share[] }[];
  authors: Share[];
  lengths: Share[];
  meanLength: number | null;
  shortest: Highlight | null;
  longest: Highlight | null;
  mostRepeated: Highlight | null;
  firstReads: number;
  rereads: number;
}
export interface Goals {
  books: number | null;
  pages: number | null;
  minutes: number | null;
  days: number | null;
}
export const emptyGoals: Goals = {
  books: null,
  pages: null,
  minutes: null,
  days: null,
};
export function calendar(start: string, end: string, monthly: boolean) {
  const date = new Date(start);
  const year = date.getUTCFullYear();
  const until = Date.UTC(year, monthly ? date.getUTCMonth() + 1 : 12, 1);
  return {
    total: (until - Date.parse(start)) / 86400000,
    elapsed: (Date.parse(end) - Date.parse(start)) / 86400000 + 1,
  };
}
export function pace(
  start: string,
  end: string,
  monthly: boolean,
  goal: number,
  count: number,
) {
  const { total, elapsed } = calendar(start, end, monthly);
  const year = new Date(start).getUTCFullYear();
  return Array.from({ length: count }, (_, i) => {
    const days = monthly
      ? i + 1
      : (Date.UTC(year, i + 1, 1) - Date.parse(start)) / 86400000;
    return (goal * Math.min(days, elapsed)) / total;
  });
}
export function insights(
  p: Period,
  previous: Period | null,
  comparison: string,
) {
  const result: string[] = [];
  const h = p.habits;
  if (h && p.total.milliseconds) {
    const evening = h.hours
      .filter((x) => x.hour >= 18)
      .reduce((sum, x) => sum + x.activity.milliseconds, 0);
    if (evening)
      result.push(
        number((evening / p.total.milliseconds) * 100) +
          " % deiner Lesezeit liegen zwischen 18 und 24 Uhr.",
      );
  }
  const top = p.profile.genres
    .map((x) => x.total)
    .filter((x) => x.name !== "Ohne Genre" && x.pages > 0)
    .sort((a, b) => b.pages - a.pages)[0];
  if (top)
    result.push(
      "Auf „" +
        top.name +
        "“ entfallen " +
        number((top.pages / p.total.pages) * 100) +
        " % deiner gelesenen Seiten.",
    );
  const before = previous?.profile.meanLength,
    now = p.profile.meanLength;
  if (before && now && Math.abs(now - before) >= 1)
    result.push(
      "Deine Bücher sind im Schnitt " +
        number(Math.abs(now - before)) +
        " Seiten " +
        (now > before ? "länger" : "kürzer") +
        " als im Vergleichszeitraum (" +
        comparison +
        ").",
    );
  if (p.profile.rereads)
    result.push(
      p.profile.rereads === 1
        ? "Ein Lesedurchgang entfällt auf einen Titel, den du schon einmal begonnen hast."
        : number(p.profile.rereads) +
            " Lesedurchgänge entfallen auf Titel, die du schon einmal begonnen hast.",
    );
  return result;
}
