import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";
import { of } from "rxjs";
import { HttpService } from "../../core/services/http/http.service";
import { GoalsComponent } from "./goals";
import { calendar, pace, emptyGoals } from "./profile.model";

it("calculates a leap-year pace through the last elapsed day", () => {
  expect(calendar("2024-01-01", "2024-02-29", false)).toEqual({
    elapsed: 60,
    total: 366,
  });
  expect(pace("2024-01-01", "2024-02-10", false, 366, 2)).toEqual([31, 41]);
  expect(pace("2024-02-01", "2024-02-03", true, 58, 3)).toEqual([2, 4, 6]);
});
it("counts daily targets separately from active days and saves by month", () => {
  const create = vi.fn().mockReturnValue(of(null));
  TestBed.configureTestingModule({
    providers: [{ provide: HttpService, useValue: { create } }],
  });
  const f = TestBed.createComponent(GoalsComponent);
  f.componentRef.setInput("period", {
    total: { books: 2, pages: 30 },
    habits: {
      start: "2024-02-01",
      end: "2024-02-02",
      calendar: [
        { activity: { milliseconds: 60000 } },
        { activity: { milliseconds: 1200000 } },
      ],
    },
  });
  f.componentRef.setInput("goals", { ...emptyGoals, minutes: 20, days: 12 });
  f.componentRef.setInput("monthly", true);
  f.componentRef.setInput("ongoing", true);
  const page = f.componentInstance;
  expect(page.progress().map((x) => x.value)).toEqual([1, 2]);
  page.edit();
  page.draft.days = 13;
  page.save();
  expect(create.mock.calls[0][2].get("month")).toBe("2");
  expect(create.mock.calls[0][1].days).toBe(13);
});
