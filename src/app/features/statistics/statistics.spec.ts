import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";
import { of } from "rxjs";
import { HttpService } from "../../core/services/http/http.service";
import { Statistics } from "./statistics";
import { compact, duration, series } from "./metrics";

it("switches time units at the specified thresholds", () => {
  const hour = 3600000;
  expect(
    [0, 1, 72, 180, 336, 720, 8760].map((h) => duration(h * hour)),
  ).toEqual([
    "0 Minuten",
    "1 Stunde",
    "3 Tage",
    "7,5 Tage",
    "2 Wochen",
    "1 Monat",
    "1 Jahr",
  ]);
  expect(duration(180 * hour, 0)).toBe("10.800 Minuten");
  expect([1234, 1250000, 1500000000].map(compact)).toEqual([
    "1,23k",
    "1,25 Mio.",
    "1,5 Mrd.",
  ]);
});

it("accumulates volumes without summing speed or filling missing rates", () => {
  const points = [
    { pages: 50, milliseconds: 3600000, books: 0.25, speed: 50 },
    { pages: 0, milliseconds: 0, books: 0, speed: null },
    { pages: 25, milliseconds: 3600000, books: 0.125, speed: 25 },
  ];
  expect(series(points, "books", true)).toEqual([0.25, 0.25, 0.375]);
  expect(series(points, "speed", true)).toEqual([50, null, 25]);
});

it("requests local calendar periods and reuses the result for chart switches", async () => {
  const total = { pages: 0, milliseconds: 0, speed: null, books: 0 };
  const p = {
    total,
    finished: 0,
    titles: 0,
    points: [total],
    untracked: 0,
    unknownLengths: 0,
    days: {},
    sessions: {},
  };
  const get = vi.fn().mockReturnValue(of({ current: p, previous: null }));
  TestBed.configureTestingModule({
    imports: [Statistics],
    providers: [{ provide: HttpService, useValue: { get } }],
  });
  const f = TestBed.createComponent(Statistics);
  f.detectChanges();
  await f.whenStable();
  expect(get.mock.calls[0][1].has("year")).toBe(false);
  expect(f.nativeElement.textContent).toContain("Keine gewerteten Sessions");
  const page = f.componentInstance;
  page.select(2);
  await f.whenStable();
  expect(get.mock.calls[1][1].get("month")).toBe(
    String(page.now.getMonth() + 1),
  );
  page.metric.set("books");
  page.cumulative.set(true);
  await f.whenStable();
  expect(get).toHaveBeenCalledTimes(2);
  page.shift(-1);
  await f.whenStable();
  expect(get.mock.calls[2][1].get("month")).toBe(
    String(page.now.getMonth() || 12),
  );
});
