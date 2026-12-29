import { ReadingSessionService } from "../../core/services/readingSession/readingSession.service";
import { BookSearchService } from "../../core/services/bookSearch/bookSearch.service";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import { LibraryService } from "../../core/services/library/library.service";
import { AuthService } from "../../core/services/auth/auth.service";
import { RouterTestingHarness } from "@angular/router/testing";
import { provideRouter, Router } from "@angular/router";
import { vi, beforeEach, it, expect } from "vitest";
import { TestBed } from "@angular/core/testing";
import { BookDetails } from "./bookDetails";
import { routes } from "../../app.routes";
import { of } from "rxjs";

const book: IBookDetails = {
  id: "G::dune",
  title: "Dune",
  subtitle: "Der Wüstenplanet",
  authors: ["Frank Herbert", "Brian Herbert"],
  publisher: "Heyne",
  publishedDate: "1965",
  description: "<p>Ein Roman über <em>Arrakis</em>.</p>",
  isbn10: "0441172717",
  isbn13: "9780441172719",
  totalPages: 412,
  categories: [
    "Fiction / Science Fiction / General",
    "Fiction / Science Fiction",
    "Fiction / Science Fiction / Space Opera",
    "Abenteuer",
    "Technik/Kultur",
  ],
  maturityRating: "NOT_MATURE",
  smallThumbnail: "http://books.google.com/dune-small",
  thumbnail: "http://books.google.com/dune",
  language: "de",
};
const getBookDetails = vi.fn<BookSearchService["getBookDetails"]>();
const addToLibrary = vi.fn<LibraryService["addToLibrary"]>();

const change = vi.fn(),
  summary = vi.fn(),
  getSessions = vi.fn();
const updateRating = vi.fn(),
  updateComment = vi.fn(),
  removeFromLibrary = vi.fn();
beforeEach(() => {
  for (const action of [updateRating, updateComment, removeFromLibrary])
    action.mockReset().mockReturnValue(of(undefined));
  getBookDetails.mockReset();
  summary.mockReset().mockReturnValue(of({ cycles: [], count: 0 }));
  getSessions.mockReset().mockReturnValue(of([]));
  change.mockReset().mockReturnValue(of(undefined));
  addToLibrary.mockReset().mockReturnValue(of(undefined));
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      {
        provide: ReadingSessionService,
        useValue: {
          change,
          summary,
          getSessions,
          home: () => of({ session: null, sessionBook: null, books: [] }),
        },
      },
      {
        provide: AuthService,
        useValue: {
          isAuthenticated: () => true,
          status: () => "unauthenticated",
        },
      },
      { provide: BookSearchService, useValue: { getBookDetails } },
      {
        provide: LibraryService,
        useValue: {
          addToLibrary,
          updateRating,
          updateComment,
          removeFromLibrary,
        },
      },
    ],
  });
});

it("resolves and renders the book for the route ID", async () => {
  getBookDetails.mockReturnValue(of({ ...book }));
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl("/bookDetails;id=G%3A%3Adune", BookDetails);

  expect(getBookDetails).toHaveBeenCalledExactlyOnceWith(book.id);
  const page = harness.routeNativeElement;
  expect(page?.querySelector("h1")?.textContent?.trim()).toBe("Dune");
  expect(page?.querySelector(".book-subtitle")?.textContent?.trim()).toBe(
    book.subtitle,
  );
  expect(page?.querySelector(".book-authors")?.textContent?.trim()).toBe(
    book.authors?.join(", "),
  );
  expect(
    Array.from(page?.querySelectorAll(".book-category") ?? [], (tag) =>
      tag.textContent?.trim(),
    ),
  ).toEqual([
    "Science Fiction",
    "Science Fiction › Space Opera",
    "Abenteuer",
    "Technik/Kultur",
  ]);
  expect(page?.querySelector(".book-description-text em")?.textContent).toBe(
    "Arrakis",
  );
  expect(
    Array.from(page?.querySelectorAll(".book-facts dd") ?? [], (field) =>
      field.textContent?.trim(),
    ),
  ).toEqual([
    "Heyne",
    "1965",
    "Deutsch",
    "412",
    "Nicht als Erwachseneninhalt eingestuft",
    "9780441172719",
    "0441172717",
  ]);
  expect(page?.textContent).not.toContain(book.categories?.[0]);
  expect(page?.querySelector("img")?.getAttribute("src")).toBe(
    "https://books.google.com/dune",
  );
});

it.each([
  ["In Bibliothek", false],
  ["Lesen starten", true],
])("saves the book when clicking %s", async (label, reading) => {
  getBookDetails.mockReturnValue(of({ ...book }));
  const harness = await RouterTestingHarness.create(
    "/bookDetails;id=G%3A%3Adune",
  );
  const buttons = harness.routeNativeElement!.querySelectorAll("button");
  const button = Array.from(buttons).find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  expect(button).toBeDefined();
  button!.click();

  expect(addToLibrary).toHaveBeenCalledExactlyOnceWith(book, false);
  if (reading)
    summary.mockReturnValue(
      of({ cycles: [{ bookId: book.id, status: 1 }], count: 0 }),
    );
  await Promise.resolve();
  await Promise.resolve();
  harness.detectChanges();
  if (reading)
    expect(change).toHaveBeenCalledWith(
      expect.objectContaining({ action: "start", bookId: book.id }),
    );
  await harness.fixture.whenStable();
  expect(harness.routeNativeElement?.textContent).toContain(
    "Aus Bibliothek löschen",
  );
});

it("shows the book placeholder when the thumbnail fails to load", async () => {
  getBookDetails.mockReturnValue(of({ ...book }));
  const harness = await RouterTestingHarness.create(
    "/bookDetails;id=G%3A%3Adune",
  );
  const page = harness.routeNativeElement;

  page?.querySelector("img")?.dispatchEvent(new Event("error"));
  harness.detectChanges();
  expect(page?.querySelector("img")).toBeNull();
  expect(
    page?.querySelector('.book-cover-placeholder [data-p-icon="book"]'),
  ).not.toBeNull();
});

it.each([null, undefined])(
  "shows the placeholder for a %s thumbnail",
  async (thumbnail) => {
    getBookDetails.mockReturnValue(of({ ...book, thumbnail } as IBookDetails));
    const harness = await RouterTestingHarness.create(
      "/bookDetails;id=G%3A%3Adune",
    );
    const page = harness.routeNativeElement;

    expect(page?.querySelector("img")).toBeNull();
    expect(page?.querySelector(".book-cover-placeholder")).not.toBeNull();
  },
);

it("redirects home without fetching when the route has no ID", async () => {
  await RouterTestingHarness.create("/bookDetails");

  expect(TestBed.inject(Router).url).toBe("/home");
  expect(getBookDetails).not.toHaveBeenCalled();
});

it("redirects home when no book matches the ID", async () => {
  getBookDetails.mockReturnValue(of(null));
  await RouterTestingHarness.create("/bookDetails;id=G%3A%3Amissing");

  expect(getBookDetails).toHaveBeenCalledExactlyOnceWith("G::missing");
  expect(TestBed.inject(Router).url).toBe("/home");
});

it("updates unread books without adding duplicates and removes by provider ID", async () => {
  getBookDetails.mockReturnValue(of({ ...book, status: 0 }));
  const harness = await RouterTestingHarness.create();
  const details = await harness.navigateByUrl(
    "/bookDetails;id=G%3A%3Adune",
    BookDetails,
  );
  expect(details.isInLibrary).toBe(true);
  details.updateRating(4);
  details.updateComment("Good");
  expect(updateRating).toHaveBeenCalledWith(book.id, 4);
  expect(updateComment).toHaveBeenCalledWith(book.id, "Good");
  expect(addToLibrary).not.toHaveBeenCalled();
  details.removeFromLibrary();
  expect(removeFromLibrary).not.toHaveBeenCalled();
  expect(details.reading.modal()).toBe("remove");
  details.confirmRemoval();
  expect(removeFromLibrary).toHaveBeenCalledWith(book.id);
  expect(details.isInLibrary).toBe(false);
});
it("handles an unknown language and saves the first rating with the new entry", async () => {
  getBookDetails.mockReturnValue(of({ ...book, language: "xyz" }));
  const harness = await RouterTestingHarness.create();
  const details = await harness.navigateByUrl(
    "/bookDetails;id=G%3A%3Adune",
    BookDetails,
  );
  expect(details.facts()).toContainEqual({ label: "Sprache", value: "xyz" });
  details.updateRating(5);
  expect(addToLibrary).toHaveBeenCalledWith(
    expect.objectContaining({ id: book.id, rating: 5 }),
    false,
  );
  expect(details.isInLibrary).toBe(true);
});

it("loads newest sessions in virtual pages and confirms removal even without a rating", async () => {
  getBookDetails.mockReturnValue(of({ ...book, status: 1 }));
  summary.mockReturnValue(of({ cycles: [], count: 95 }));
  const harness = await RouterTestingHarness.create();
  const details = await harness.navigateByUrl(
    "/bookDetails;id=G%3A%3Adune",
    BookDetails,
  );
  expect(details.rows()).toHaveLength(95);
  expect(details.rowHeight).toBeLessThan(90);
  expect(details.scrollHeight()).toBe("304px");
  const page = harness.routeNativeElement!;
  expect(
    Array.from(
      page.querySelectorAll(".book-description,.book-comment,.session-header"),
      (el) => el.className,
    ),
  ).toEqual([
    "book-panel book-description",
    "book-panel book-comment",
    "session-header",
  ]);
  expect(
    page.querySelector('.book-actions [data-p-icon="trash"]'),
  ).not.toBeNull();
  expect(getSessions).toHaveBeenCalledWith({
    bookId: book.id,
    skip: 0,
    limit: 40,
    orderBy: "sessionStart",
    orderAscending: false,
  });
  details.loadRows({ first: 38, last: 50 });
  expect(getSessions).toHaveBeenCalledTimes(2);
  expect(getSessions).toHaveBeenLastCalledWith(
    expect.objectContaining({ skip: 40 }),
  );
  details.removeFromLibrary();
  expect(details.reading.modal()).toBe("remove");
  expect(removeFromLibrary).not.toHaveBeenCalled();
});

it("saves a page position without logging a reading session", async () => {
  getBookDetails.mockReturnValue(of({ ...book, status: 0 }));
  const harness = await RouterTestingHarness.create();
  const details = await harness.navigateByUrl(
    "/bookDetails;id=G%3A%3Adune",
    BookDetails,
  );
  const button = Array.from(
    harness.routeNativeElement!.querySelectorAll("button"),
  ).find((b) => b.textContent.includes("Seitenstand festlegen"));
  button!.click();
  const store = details.reading;
  expect(store.modal()).toBe("position");
  store.pages = 500;
  await store.submit();
  expect(change).not.toHaveBeenCalled();
  store.pages = 200;
  await store.submit();
  expect(change).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      bookId: book.id,
      action: "position",
      pages: 200,
    }),
  );
});

it("separates imported pages from later corrections", async () => {
  getBookDetails.mockReturnValue(of({ ...book, status: 0 }));
  const harness = await RouterTestingHarness.create();
  const details = await harness.navigateByUrl(
    "/bookDetails;id=G%3A%3Adune",
    BookDetails,
  );
  const store = details.reading;
  store.open("position", book);
  store.pages = 100;
  store.initial = true;
  await store.submit();
  expect(change).toHaveBeenCalledWith(
    expect.objectContaining({ action: "initial", pages: 100 }),
  );
  store.open("position", book);
  expect(store.initial).toBe(false);
});

it("copies a portable NFC URL and starts once after resolving the book", async () => {
  getBookDetails.mockReturnValue(of({ ...book, status: 1 }));
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl("/nfc/G%3A%3Adune", BookDetails);
  expect(TestBed.inject(Router).url).toMatch(/^\/bookDetails;id=/);
  expect(change).toHaveBeenCalledExactlyOnceWith({
    action: "start",
    bookId: book.id,
    newCycle: false,
  });
  page.reading.load(book.id);
  expect(change).toHaveBeenCalledTimes(1);
  const writeText = vi.fn().mockResolvedValue(undefined);
  const previous = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  try {
    harness
      .routeNativeElement!.querySelector<HTMLButtonElement>(".nfc-link")!
      .click();
    expect(writeText).toHaveBeenCalledWith(
      new URL("nfc/G%3A%3Adune", document.baseURI).href,
    );
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(page.nfcInfo()).toBe(true);
    const info = document.querySelector(".nfc-info")!;
    expect(info.textContent).toContain("als URL");
    expect(info.textContent).toContain("Dune");
    expect(info.textContent).toContain("Seiteneingabe");
    info.querySelector("button")!.click();
    expect(page.nfcInfo()).toBe(false);
    writeText.mockRejectedValueOnce(new Error());
    await page.copyNfcLink(book.id);
    expect(page.manualLink()).toBe(writeText.mock.calls[0][0]);
    expect(page.nfcInfo()).toBe(true);
  } finally {
    if (previous) Object.defineProperty(navigator, "clipboard", previous);
    else Reflect.deleteProperty(navigator, "clipboard");
  }
});

it.each([
  [book.id, "stop"],
  ["G::other", "switch"],
])("opens the appropriate NFC dialog for %s", async (bookId, mode) => {
  const active = {
    id: "a",
    bookId,
    sessionStartPage: 2,
    sessionStart: Date.now(),
  };
  summary.mockReturnValue(of({ active, cycles: [], count: 0 }));
  getBookDetails.mockReturnValue(of({ ...book }));
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl("/nfc/G::dune", BookDetails);
  expect(page.reading.modal()).toBe(mode);
  expect(page.reading.session).toEqual(active);
  expect(change).not.toHaveBeenCalled();
});
it("keeps the NFC book through sign in without fetching private data", async () => {
  vi.spyOn(TestBed.inject(AuthService), "isAuthenticated").mockReturnValue(
    false,
  );
  const harness = await RouterTestingHarness.create("/nfc/G::dune");
  expect(
    TestBed.inject(Router).parseUrl(TestBed.inject(Router).url).queryParams,
  ).toEqual({ nfcBook: book.id });
  expect(harness.routeNativeElement).toBeTruthy();
  expect(getBookDetails).not.toHaveBeenCalled();
});

it("ignores an invalid NFC id before resolving or starting", async () => {
  await RouterTestingHarness.create("/nfc/invalid");
  expect(TestBed.inject(Router).url).toBe("/home");
  expect(getBookDetails).not.toHaveBeenCalled();
  expect(change).not.toHaveBeenCalled();
});
it("does not toggle the session on a normal details visit", async () => {
  getBookDetails.mockReturnValue(of({ ...book }));
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl(
    "/bookDetails;id=G::dune",
    BookDetails,
  );
  expect(page.reading.modal()).toBeNull();
  expect(change).not.toHaveBeenCalled();
});

it("submits only the pages read and renders each session after a manual position", async () => {
  getBookDetails.mockReturnValue(of({ ...book, status: 0 }));
  const harness = await RouterTestingHarness.create();
  const details = await harness.navigateByUrl(
    "/bookDetails;id=G::dune",
    BookDetails,
  );
  const store = details.reading;
  const cycle = (readPages: number) => ({
    bookId: book.id,
    status: 1,
    readPages,
    totalReadingTime: 0,
  });
  summary.mockReturnValue(of({ cycles: [cycle(131)], count: 0 }));
  store.open("position", book);
  store.pages = 131;
  await store.submit();
  const rows = [];
  for (const [start, pages, end] of [
    [131, 46, 177],
    [177, 30, 207],
  ]) {
    const active = {
      id: "row" + start,
      bookId: book.id,
      sessionStartPage: start,
      sessionStart: Date.now(),
      sessionEnd: null,
      updatedAt: 1,
    };
    summary.mockReturnValue(
      of({ active, cycles: [cycle(start)], count: rows.length + 1 }),
    );
    store.begin(details.bookData()!);
    await vi.waitFor(() =>
      expect(store.active()?.sessionStartPage).toBe(start),
    );
    store.open("stop", details.bookData()!, store.active());
    store.pages = pages;
    rows.unshift({
      ...active,
      sessionEndPage: end,
      pagesRead: pages,
      sessionEnd: Date.now(),
    });
    summary.mockReturnValue(of({ cycles: [cycle(end)], count: rows.length }));
    getSessions.mockReturnValue(of([...rows]));
    await store.submit();
    expect(change).toHaveBeenLastCalledWith(
      expect.objectContaining({ action: "stop", pages, sessionId: active.id }),
    );
    harness.detectChanges();
    expect(
      harness.routeNativeElement!.querySelector("reading-progress .facts")
        ?.textContent,
    ).toContain(end + " von 412 Seiten");
    expect(details.rows()[0]).toMatchObject({
      sessionStartPage: start,
      sessionEndPage: end,
    });
  }
  expect(details.rows()[1]).toMatchObject({
    sessionStartPage: 131,
    sessionEndPage: 177,
  });
});

it("allows excluding and restoring a session without rounding the original times", async () => {
  getBookDetails.mockReturnValue(of({ ...book, status: 1 }));
  const harness = await RouterTestingHarness.create();
  const details = await harness.navigateByUrl(
    "/bookDetails;id=G::dune",
    BookDetails,
  );
  const store = details.reading;
  store.open("manual", book);
  harness.detectChanges();
  await harness.fixture.whenStable();
  const checkbox = () =>
    document.querySelector<HTMLInputElement>(
      "input[name=excludeFromStatistics]",
    )!;
  expect(checkbox().checked).toBe(false);
  expect(document.querySelector(".statistics-help")).not.toBeNull();
  checkbox().click();
  store.pages = 8;
  await store.submit();
  expect(change).toHaveBeenLastCalledWith(
    expect.objectContaining({ action: "manual", excludeFromStatistics: true }),
  );
  const row = {
    id: "test",
    sessionStart: 1000123,
    sessionEnd: 1000987,
    sessionStartPage: 0,
    sessionEndPage: 8,
    bookId: book.id,
    userId: "u",
    pagesRead: 8,
    createdAt: 1,
    updatedAt: 2,
    excludeFromStatistics: true,
  };
  store.open("edit", book, row);
  harness.detectChanges();
  await harness.fixture.whenStable();
  expect(store.excludeFromStatistics).toBe(true);
  store.excludeFromStatistics = false;
  await store.submit();
  expect(change).toHaveBeenLastCalledWith(
    expect.objectContaining({
      action: "edit",
      excludeFromStatistics: false,
      start: 1000123,
      end: 1000987,
    }),
  );
  store.open("manual", book);
  expect(store.excludeFromStatistics).toBe(false);
});
