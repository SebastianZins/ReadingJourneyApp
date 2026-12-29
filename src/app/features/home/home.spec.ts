import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { Home } from "./home";
import { beforeEach, expect, it, vi } from "vitest";
import { of, throwError } from "rxjs";
import { ReadingSessionService } from "../../core/services/readingSession/readingSession.service";
import { LibraryService } from "../../core/services/library/library.service";

const book = {
  id: "a",
  title: "Dune",
  authors: ["Frank Herbert"],
  status: 1,
  totalPages: 400,
  readPages: 200,
};
const session = {
  id: "session",
  bookId: "a",
  sessionStart: Date.now() - 40000,
  sessionEnd: null,
  sessionStartPage: 200,
  updatedAt: 123,
};
const home = vi.fn(),
  change = vi.fn();
beforeEach(() => {
  home.mockReset();
  change.mockReset().mockReturnValue(of(undefined));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ReadingSessionService, useValue: { home, change } },
      { provide: LibraryService, useValue: {} },
    ],
  });
});
function render() {
  const fixture = TestBed.createComponent(Home);
  fixture.detectChanges();
  return {
    fixture,
    root: fixture.nativeElement as HTMLElement,
    reading: fixture.componentInstance.reading,
  };
}
it("renders three book links and progress and stops a live timer using the common dialog", async () => {
  home.mockReturnValue(
    of({
      session,
      sessionBook: book,
      books: [book, { ...book, id: "b", totalPages: 0 }, { ...book, id: "c" }],
    }),
  );
  const { root, reading } = render();
  expect(root.querySelectorAll(".books .entry")).toHaveLength(3);
  expect(root.querySelectorAll("progress")).toHaveLength(2);
  expect(root.querySelector(".entry")?.getAttribute("href")).toBe(
    "/bookDetails;id=a",
  );
  expect(root.textContent).toContain("50 %");
  expect(root.textContent).toContain("Laufende Session");
  root.querySelector<HTMLButtonElement>(".session button")!.click();
  expect(reading.modal()).toBe("stop");
  reading.setPosition(true);
  reading.pages = 215;
  await reading.submit();
  expect(change).toHaveBeenCalledWith(
    expect.objectContaining({
      action: "stop",
      bookId: "a",
      pages: 15,
      excludeFromStatistics: false,
      sessionId: "session",
      version: 123,
    }),
  );
  expect(home).toHaveBeenCalledTimes(2);
});
it("continues the latest completed session with a new timer", async () => {
  home.mockReturnValue(
    of({
      session: {
        ...session,
        sessionEnd: session.sessionStart + 26000,
        sessionEndPage: 225,
      },
      sessionBook: book,
      books: [book],
    }),
  );
  const { root, fixture } = render();
  expect(root.textContent).toContain("Letzte Session");
  expect(root.textContent).toContain("00:00:26");
  expect(root.textContent).toContain("200 → 225");
  root.querySelector<HTMLButtonElement>(".session button")!.click();
  await fixture.whenStable();
  expect(change).toHaveBeenCalledExactlyOnceWith({
    action: "start",
    bookId: "a",
    newCycle: false,
  });
});
it("keeps an empty library useful and supports retrying a failed load", () => {
  home
    .mockReturnValueOnce(throwError(() => new Error()))
    .mockReturnValue(of({ session: null, sessionBook: null, books: [] }));
  const { root, fixture } = render();
  expect(root.querySelector('[role="alert"]')).not.toBeNull();
  fixture.componentInstance.retry();
  fixture.detectChanges();
  expect(root.querySelector(".session")).toBeNull();
  expect(root.querySelector(".empty a")?.getAttribute("href")).toBe("/library");
  expect(root.querySelector('[role="alert"]')).toBeNull();
});

it("opens the scanned ISBN without a stale search or language restriction", async () => {
  home.mockReturnValue(of({ session: null, sessionBook: null, books: [] }));
  const { fixture, root } = render();
  expect(root.querySelector("barcode-scanner + input")).not.toBeNull();
  expect(
    root.querySelector('barcode-scanner button svg[data-p-icon="barcode"]'),
  ).not.toBeNull();
  const nav = vi
    .spyOn(TestBed.inject(Router), "navigate")
    .mockResolvedValue(true);
  await fixture.componentInstance.onScan({ isbn: "9780441172719" });
  expect(nav).toHaveBeenCalledWith([
    "/search",
    { search: "978-0-441-17271-9" },
  ]);
});
