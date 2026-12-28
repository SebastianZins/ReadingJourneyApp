import { EReadingStatus } from "../../core/enums/readingStatus.enum";
import { LibraryService } from "../../core/services/library/library.service";
import { BookSearchService } from "../../core/services/bookSearch/bookSearch.service";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import { RouterTestingHarness } from "@angular/router/testing";
import { provideRouter, Router } from "@angular/router";
import { TestBed } from "@angular/core/testing";
import { SearchComponent } from "./search";
import { expect, it, vi } from "vitest";
import { of, Subject } from "rxjs";

function book(googleId: string, title: string): IBookDetails {
  return {
    id: `G::${googleId}`,
    authors: ["Author"],
    categories: [],
    totalPages: 120,
    title,
  };
}

it("sorts all loaded pages together, including after a direction change", async () => {
  const first = book("b", "Beta");
  const second = book("z", "Zulu");
  const third = book("a", "Alpha");
  const searchForBooks = vi
    .fn()
    .mockReturnValueOnce(of([first, second]))
    .mockReturnValueOnce(of([third, first]));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "search", component: SearchComponent }]),
      { provide: BookSearchService, useValue: { searchForBooks } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  const search = await harness.navigateByUrl(
    "/search;search=Test;orderBy=title;orderAscending=false",
    SearchComponent,
  );
  expect(search.showAllFilterOptions()).toBe(true);
  expect(search.overviewItems()).toEqual([second, first]);
  search.loadMore();
  expect(search.overviewItems()).toEqual([second, first, third]);
  search.sorting.orderAscending.set(true);
  expect(search.overviewItems()).toEqual([third, first, second]);
  search.sorting.orderBy.set("relevance");
  expect(search.overviewItems()).toEqual([first, second, third]);
  expect(searchForBooks).toHaveBeenCalledTimes(2);
});

it("includes unsaved and explicitly unread search hits and leaves the original data intact", async () => {
  const unsaved = book("a", "Unsaved");
  const unread = { ...book("b", "Unread"), status: EReadingStatus.Unread };
  const reading = { ...book("c", "Reading"), status: EReadingStatus.Reading };
  const searchForBooks = vi
    .fn()
    .mockReturnValue(of([unsaved, unread, reading]));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "search", component: SearchComponent }]),
      { provide: BookSearchService, useValue: { searchForBooks } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  const search = await harness.navigateByUrl(
    "/search;search=Test;status=0",
    SearchComponent,
  );
  expect(search.showAllFilterOptions()).toBe(true);
  expect(search.overviewItems()).toEqual([unsaved, unread]);
  expect(unsaved.status).toBeUndefined();
  search.onSearch({ search: "Test", status: EReadingStatus.Reading });
  expect(search.overviewItems()).toEqual([reading]);
  search.onSearch({ search: "Test" });
  expect(search.overviewItems()).toEqual([unsaved, unread, reading]);
});

it("keeps paging after a page without status matches and stops after an empty response", async () => {
  const paused = { ...book("b", "Paused"), status: EReadingStatus.Paused };
  const searchForBooks = vi
    .fn()
    .mockReturnValueOnce(of([book("a", "Other")]))
    .mockReturnValueOnce(of([paused, book("c", "More")]))
    .mockReturnValueOnce(of([]));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "search", component: SearchComponent }]),
      { provide: BookSearchService, useValue: { searchForBooks } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  const search = await harness.navigateByUrl(
    "/search;search=Test;status=2",
    SearchComponent,
  );
  await harness.fixture.whenStable();
  expect(search.overviewItems()).toEqual([]);
  expect(
    harness.routeNativeElement!.querySelector('[role="status"]')?.textContent,
  ).toContain("bisher geladenen Büchern");
  expect(
    harness.routeNativeElement!.querySelector("book-view-selector"),
  ).toBeNull();
  harness
    .routeNativeElement!.querySelector<HTMLButtonElement>(
      ".load-more-button-wrapper button",
    )!
    .click();
  expect(search.overviewItems()).toEqual([paused]);
  search.loadMore();
  expect(search.canLoadMore()).toBe(false);
  expect(search.overviewItems()).toEqual([paused]);
});

it("uses the library for a status-only search without Google paging", async () => {
  const canceled = {
    ...book("a", "Canceled"),
    status: EReadingStatus.Canceled,
  };
  const getLibraryItems = vi.fn().mockReturnValue(of([canceled]));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "search", component: SearchComponent }]),
      { provide: LibraryService, useValue: { getLibraryItems } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  const search = await harness.navigateByUrl(
    "/search;status=3",
    SearchComponent,
  );
  expect(getLibraryItems).toHaveBeenCalledWith(
    "createdAt",
    true,
    expect.objectContaining({ status: EReadingStatus.Canceled }),
  );
  expect(search.overviewItems()).toEqual([canceled]);
  expect(search.canLoadMore()).toBe(false);
});

it("restores a search from the route without changing the URL", async () => {
  const searchForBooks = vi.fn().mockReturnValue(of([]));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "search", component: SearchComponent }]),
      { provide: BookSearchService, useValue: { searchForBooks } },
    ],
  });
  const url = "/search;search=Dune;author=Herbert";
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();

  expect(searchForBooks).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      language: "de",
      search: "Dune",
      author: "Herbert",
    }),
    0,
  );
  expect(TestBed.inject(Router).url).toBe(url);
});

it("renders newly loaded books as soon as the next page arrives", async () => {
  const firstBook = book("first", "Erstes Buch");
  const nextBook = book("second", "Zweites Buch");
  const firstPage = [firstBook];
  const nextPage = new Subject<IBookDetails[]>();
  const searchForBooks = vi
    .fn<BookSearchService["searchForBooks"]>()
    .mockReturnValueOnce(of(firstPage))
    .mockReturnValueOnce(nextPage);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "search", component: SearchComponent }]),
      { provide: BookSearchService, useValue: { searchForBooks } },
    ],
  });
  const harness = await RouterTestingHarness.create("/search");
  const fixture = harness.fixture;
  const element = harness.routeNativeElement!;
  const renderedTitles = () =>
    Array.from(
      element.querySelectorAll("book-overview-item h2"),
      (heading) => heading.textContent,
    );

  await fixture.whenStable();
  const input = element.querySelector<HTMLInputElement>(".search-bar input")!;
  const searchButton = element.querySelector<HTMLButtonElement>(
    ".search-bar > button",
  )!;
  expect(searchButton.disabled).toBe(true);

  input.value = "Buch";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await fixture.whenStable();
  searchButton.click();
  await fixture.whenStable();
  const firstQuery = {
    language: "de",
    search: "Buch",
  };
  expect(searchForBooks).toHaveBeenCalledExactlyOnceWith(firstQuery, 0);
  expect(TestBed.inject(Router).url).toBe("/search;language=de;search=Buch");
  expect(renderedTitles()).toEqual(["Erstes Buch"]);

  const loadMoreButton = element.querySelector<HTMLButtonElement>(
    ".load-more-button-wrapper button",
  );
  loadMoreButton!.click();
  await fixture.whenStable();
  expect(searchForBooks).toHaveBeenCalledTimes(2);
  expect(searchForBooks).toHaveBeenLastCalledWith(firstQuery, 1);
  expect(renderedTitles()).toEqual(["Erstes Buch"]);
  nextPage.next([firstBook, nextBook, nextBook]);
  nextPage.complete();
  await fixture.whenStable();

  expect(renderedTitles()).toEqual(["Erstes Buch", "Zweites Buch"]);
  expect(firstPage).toEqual([firstBook]);
});
it("restores an author-only search and ignores an older response after a new search", async () => {
  const first = new Subject<IBookDetails[]>();
  const searchForBooks = vi
    .fn()
    .mockReturnValueOnce(first)
    .mockReturnValueOnce(of([book("new", "New")]));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "search", component: SearchComponent }]),
      { provide: BookSearchService, useValue: { searchForBooks } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  const search = await harness.navigateByUrl(
    "/search;author=Herbert",
    SearchComponent,
  );
  expect(searchForBooks).toHaveBeenCalledWith(
    expect.objectContaining({ author: "Herbert" }),
    0,
  );
  search.bookOverviewList.searchQueryData = { search: "New" };
  search.bookOverviewList.onSearch();
  first.next([book("old", "Old")]);
  first.complete();
  await harness.fixture.whenStable();
  expect(search.overviewItems()?.map((item) => item.id)).toEqual(["G::new"]);
  expect(search.page()).toBe(0);
});

it("searches Google by formatted ISBN without stale filters and restores it without a language limit", async () => {
  const searchForBooks = vi.fn().mockReturnValue(of([]));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "search", component: SearchComponent }]),
      { provide: BookSearchService, useValue: { searchForBooks } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl("/search", SearchComponent);
  page.bookOverviewList.searchQueryData = {
    title: "old",
    language: "de",
    isbn: "old",
  };
  await page.bookOverviewList.onScan({ isbn: "9780441172719" });
  await harness.fixture.whenStable();
  expect(searchForBooks).toHaveBeenCalledExactlyOnceWith(
    { search: "978-0-441-17271-9" },
    0,
  );
  expect(TestBed.inject(Router).url).toBe("/search;search=978-0-441-17271-9");
  expect(page.showAllFilterOptions()).toBe(false);
});
it("restores the formatted ISBN without an implicit German language filter", async () => {
  const searchForBooks = vi.fn().mockReturnValue(of([]));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "search", component: SearchComponent }]),
      { provide: BookSearchService, useValue: { searchForBooks } },
    ],
  });
  await RouterTestingHarness.create("/search;search=978-0-441-17271-9");
  expect(searchForBooks).toHaveBeenCalledTimes(1);
  expect(searchForBooks.mock.calls.at(-1)?.[0].search).toBe(
    "978-0-441-17271-9",
  );
  expect(searchForBooks.mock.calls.at(-1)?.[0].language).toBeUndefined();
});
