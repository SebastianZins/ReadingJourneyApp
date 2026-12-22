import { TestBed } from "@angular/core/testing";
import { of, Subject } from "rxjs";
import { expect, it, vi } from "vitest";
import { IBookData } from "../../core/models/book/bookData.model";
import { IBookSearchResult } from "../../core/models/book/bookSearchResult.model";
import { BookSearchService } from "../../core/services/bookSearch.service";
import { Search } from "./search";

function book(googleId: string, title: string): IBookData {
  return {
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
    .fn()
    .mockReturnValueOnce(of(firstPage))
    .mockReturnValueOnce(nextPage);
  TestBed.configureTestingModule({
    providers: [{ provide: BookSearchService, useValue: { searchForBooks } }],
  });
  const fixture = TestBed.createComponent(Search);
  const element: HTMLElement = fixture.nativeElement;
  const renderedTitles = () =>
    Array.from(
      element.querySelectorAll("book-search-preview h2"),
      (heading) => heading.textContent,
    );

  fixture.componentInstance.searchQuery = "Buch";
  fixture.componentInstance.onSearch();
  await fixture.whenStable();
  expect(renderedTitles()).toEqual(["Erstes Buch"]);

  const loadMoreButton = element.querySelector<HTMLButtonElement>(
    ".load-more-button-wrapper button",
  );
  expect(loadMoreButton).not.toBeNull();
  loadMoreButton?.click();
  await fixture.whenStable();
  nextPage.next({ totalCount: 2, items: [firstBook, nextBook, nextBook] });
  nextPage.complete();
  await fixture.whenStable();

  expect(renderedTitles()).toEqual(["Erstes Buch", "Zweites Buch"]);
  expect(firstPage.items).toEqual([firstBook]);
});
