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
  const searchButton =
    element.querySelector<HTMLButtonElement>(".search-bar button")!;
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
