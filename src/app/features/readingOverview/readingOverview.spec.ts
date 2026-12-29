import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { By } from "@angular/platform-browser";
import { beforeEach, it, expect, vi } from "vitest";
import { of } from "rxjs";
import { LibraryComponent } from "../library/library";
import { ReadingOverviewComponent } from "./readingOverview";
import { LibraryService } from "../../core/services/library/library.service";
import { ReadingSessionService } from "../../core/services/readingSession/readingSession.service";
import { duration } from "../../common/reading/readingStore";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";

const book: IBookDetails = {
  id: "a",
  title: "Dune",
  authors: [],
  categories: [],
  status: 1,
  totalPages: 100,
  readPages: 25,
};
const active = {
  bookId: "b",
  sessionStart: Date.now(),
  sessionStartPage: 7,
  id: "abc",
  updatedAt: 2,
};
const change = vi.fn(),
  getLibraryItems = vi.fn();
beforeEach(() => {
  change.mockReset().mockReturnValue(of(undefined));
  getLibraryItems
    .mockReset()
    .mockReturnValue(
      of([
        book,
        { ...book, id: "b", title: "B" },
        { ...book, id: "c", isHidden: true },
        { ...book, id: "d", status: 2 },
      ]),
    );
  TestBed.configureTestingModule({
    imports: [ReadingOverviewComponent],
    providers: [
      provideRouter([]),
      { provide: LibraryService, useValue: { getLibraryItems } },
      {
        provide: ReadingSessionService,
        useValue: {
          summary: () => of({ cycles: [], active, count: 0 }),
          change,
        },
      },
    ],
  });
});
it("loads reading books across languages, pins the active book and navigates to details", () => {
  const fixture = TestBed.createComponent(ReadingOverviewComponent);
  fixture.detectChanges();
  const list: LibraryComponent = fixture.debugElement.query(
    By.directive(LibraryComponent),
  ).componentInstance;
  expect(getLibraryItems).toHaveBeenCalledWith(
    "lastRead",
    false,
    expect.objectContaining({ language: undefined, status: 1 }),
  );
  expect(list.displayed()?.map((x) => x.id)).toEqual(["b", "a"]);
  expect(fixture.nativeElement.textContent).toContain("25 %");
  expect(fixture.nativeElement.textContent).toContain("Session stoppen");
  const navigate = vi
    .spyOn(TestBed.inject(Router), "navigate")
    .mockResolvedValue(true);
  fixture.nativeElement.querySelector("book-overview-item .card").click();
  expect(navigate).toHaveBeenCalledWith(["bookDetails", { id: "b" }]);
  expect(duration(90061000)).toBe("25:01:01");
});
it.each([true, false])(
  "requires explicit switching and closes the old session first, discard=%s",
  async (discard) => {
    const fixture = TestBed.createComponent(ReadingOverviewComponent);
    fixture.detectChanges();
    const store = fixture.componentInstance.reading;
    store.begin({ ...book, id: "b" });
    expect(store.modal()).toBeNull();
    store.begin(book);
    expect(store.modal()).toBe("switch");
    expect(change).not.toHaveBeenCalled();
    store.pages = -2;
    store.excludeFromStatistics = true;
    await store.submit(discard);
    expect(change.mock.calls[0][0].excludeFromStatistics).toBe(
      discard ? undefined : true,
    );
    expect(change.mock.calls[1][0].excludeFromStatistics).toBeUndefined();
    expect(change.mock.calls[0][0]).toMatchObject({
      action: discard ? "delete" : "stop",
      bookId: "b",
      version: 2,
    });
    expect(change.mock.calls[1][0]).toMatchObject({
      action: "start",
      bookId: "a",
    });
  },
);
it("validates manual entries and accepts zero pages", async () => {
  const fixture = TestBed.createComponent(ReadingOverviewComponent);
  fixture.detectChanges();
  const store = fixture.componentInstance.reading;
  store.open("manual", book);
  await store.submit();
  expect(change).not.toHaveBeenCalled();
  store.pages = 0;
  await store.submit();
  expect(change).toHaveBeenCalledWith(
    expect.objectContaining({ action: "manual", pages: 0 }),
  );
});

it("converts a target page into a signed change and preserves the preview when switching modes", async () => {
  const fixture = TestBed.createComponent(ReadingOverviewComponent);
  fixture.detectChanges();
  const store = fixture.componentInstance.reading;
  store.open("stop", { ...book, id: "b" }, store.active());
  store.pages = 3;
  store.setPosition(true);
  expect(store.pages).toBe(10);
  store.pages = 5;
  expect(store.delta).toBe(-2);
  await store.submit();
  expect(change).toHaveBeenCalledWith(
    expect.objectContaining({ action: "stop", bookId: "b", pages: -2 }),
  );
});
it("can finish directly in the stop dialog with one request", async () => {
  const fixture = TestBed.createComponent(ReadingOverviewComponent);
  fixture.detectChanges();
  const store = fixture.componentInstance.reading;
  store.open("stop", { ...book, id: "b" }, store.active());
  store.setPosition(true);
  store.setFinished(true);
  store.excludeFromStatistics = true;
  expect(store.pages).toBe(100);
  await store.submit();
  expect(change).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      action: "stop",
      status: 4,
      pages: 93,
      excludeFromStatistics: true,
    }),
  );
  expect(store.modal()).toBeNull();
});
it("offers completion at the last page if it was not selected", async () => {
  const fixture = TestBed.createComponent(ReadingOverviewComponent);
  fixture.detectChanges();
  const store = fixture.componentInstance.reading;
  store.open("stop", { ...book, id: "b" }, store.active());
  store.pages = 93;
  await store.submit();
  expect(store.modal()).toBe("finish");
});

it("keeps the reading status when scanning into the general search", async () => {
  const fixture = TestBed.createComponent(ReadingOverviewComponent);
  fixture.detectChanges();
  const list: LibraryComponent = fixture.debugElement.query(
    By.directive(LibraryComponent),
  ).componentInstance;
  const navigate = vi
    .spyOn(TestBed.inject(Router), "navigate")
    .mockResolvedValue(true);
  await list.bookOverviewList.onScan({ isbn: "9780441172719" });
  expect(getLibraryItems).toHaveBeenLastCalledWith("lastRead", false, {
    search: "978-0-441-17271-9",
    status: 1,
  });
  expect(navigate).toHaveBeenCalledWith([
    "read",
    expect.objectContaining({ search: "978-0-441-17271-9" }),
  ]);
});
