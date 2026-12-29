import { expect, it, vi } from "vitest";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { of } from "rxjs";
import { HttpService } from "../../core/services/http/http.service";
import { matrix, monthGrid, Habits } from "./habits.model";
import { HabitsComponent } from "./habits";

const activity = { sessions: 1, pages: 20, milliseconds: 1200000 };
const hours = [
  { weekday: 0, hour: 5, activity },
  { weekday: 0, hour: 10, activity },
  { weekday: 1, hour: 18, activity },
];
it("groups local times and keeps weekday and column totals", () => {
  const m = matrix(hours, "pages", false);
  expect(m.totals).toEqual([40, 20, 0, 0, 0, 0, 0]);
  expect(m.columns).toEqual([0, 40, 0, 0, 20]);
  expect(matrix(hours, "sessions", true).rows[1][18]).toBe(1);
  expect(matrix([], "milliseconds", false).max).toBe(0);
});
it("places leap days on a Monday-first grid independent of the browser zone", () => {
  const feb = monthGrid(2024, 1);
  expect(feb.offset).toBe(3);
  expect(feb.days.at(-1)).toBe("2024-02-29");
  expect(monthGrid(2025, 1).days.length).toBe(28);
});
it("fetches only the selected day's sessions and no data on metric changes", async () => {
  const get = vi.fn().mockReturnValue(of([]));
  TestBed.configureTestingModule({
    imports: [HabitsComponent],
    providers: [provideRouter([]), { provide: HttpService, useValue: { get } }],
  });
  const f = TestBed.createComponent(HabitsComponent);
  const habits: Habits = {
    start: "2024-02-01",
    end: "2024-02-29",
    calendar: [{ date: "2024-02-29", activity }],
    hours,
    streak: 1,
    longest: 1,
    summary: {
      count: 0,
      meanTime: 0,
      medianTime: 0,
      meanPages: 0,
      medianPages: 0,
      histogram: [],
    },
  };
  f.componentRef.setInput("habits", habits);
  f.componentRef.setInput("tab", 2);
  f.componentRef.setInput("current", false);
  f.detectChanges();
  await f.whenStable();
  f.componentInstance.metric.set("pages");
  await f.whenStable();
  expect(get).not.toHaveBeenCalled();
  const day = f.nativeElement.querySelector(".month button:enabled");
  expect(day.textContent.trim()).toBe("29");
  day.click();
  await f.whenStable();
  expect(get).toHaveBeenCalledTimes(1);
  expect(get.mock.calls[0][1].get("date")).toBe("2024-02-29");
  expect(get.mock.calls[0][1].get("zone")).toBeTruthy();
});
