import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { of, Subject } from "rxjs";
import { expect, it, vi } from "vitest";
import { IBookData } from "../../core/models/book/bookData.model";
import { IBookSearchResult } from "../../core/models/book/bookSearchResult.model";
import { BookSearchService } from "../../core/services/bookSearch.service";
import { Search } from "./search";

function book(googleId: string, title: string): IBookData {
  return {
    id: `G::${googleId}`,
    googleId,
    title,
    kind: null,
    googleEtag: null,
    subtitle: null,
    authors: null,
    publisher: null,
    publishedDate: null,
    description: null,
    isbn10: null,
    isbn13: null,
    pageCount: null,
    printType: null,
    categories: null,
    maturityRating: null,
    smallThumbnail: null,
    thumbnail: null,
    language: null,
  };
}

it("renders newly loaded books as soon as the next page arrives", async () => {
  const firstBook = book("first", "Erstes Buch");
  const nextBook = book("second", "Zweites Buch");
  const firstPage = { totalCount: 2, items: [firstBook] };
  const nextPage = new Subject<IBookSearchResult>();
  const searchForBooks = vi
    .fn<BookSearchService["searchForBooks"]>()
    .mockReturnValueOnce(of(firstPage))
    .mockReturnValueOnce(nextPage);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "search", component: Search }]),
      { provide: BookSearchService, useValue: { searchForBooks } },
    ],
  });
  const harness = await RouterTestingHarness.create("/search");
  const fixture = harness.fixture;
  const element = harness.routeNativeElement!;
  const renderedTitles = () =>
    Array.from(
      element.querySelectorAll("book-search-preview h2"),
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
    page: 0,
    language: "de",
    search: "Buch",
    title: undefined,
    author: undefined,
    publisher: undefined,
    subject: undefined,
    isbn: undefined,
    issn: undefined,
    negateTitle: false,
    negateAuthor: false,
    negatePublisher: false,
    negateSubject: false,
  };
  expect(searchForBooks).toHaveBeenCalledExactlyOnceWith(firstQuery);
  expect(TestBed.inject(Router).url).toBe("/search;language=de;search=Buch");
  expect(renderedTitles()).toEqual(["Erstes Buch"]);

  const loadMoreButton = element.querySelector<HTMLButtonElement>(
    ".load-more-button-wrapper button",
  );
  loadMoreButton!.click();
  await fixture.whenStable();
  expect(searchForBooks).toHaveBeenCalledTimes(2);
  expect(searchForBooks).toHaveBeenLastCalledWith({ ...firstQuery, page: 1 });
  expect(renderedTitles()).toEqual(["Erstes Buch"]);
  nextPage.next({ totalCount: 2, items: [firstBook, nextBook, nextBook] });
  nextPage.complete();
  await fixture.whenStable();

  expect(renderedTitles()).toEqual(["Erstes Buch", "Zweites Buch"]);
  expect(firstPage.items).toEqual([firstBook]);
});
