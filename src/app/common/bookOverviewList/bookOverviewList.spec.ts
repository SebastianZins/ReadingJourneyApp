import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";
import { BookOverviewListComponent } from "./bookOverviewList";
import { provideRouter, Router } from "@angular/router";
import { EReadingStatus } from "../../core/enums/readingStatus.enum";
const book = {
  id: "G::dune",
  title: "Dune",
  subtitle: "Roman",
  authors: ["A", "B"],
  totalPages: 300,
  categories: [],
  thumbnail: "http://books.google.com/a",
};
function setup() {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const navigate = vi
    .spyOn(TestBed.inject(Router), "navigate")
    .mockResolvedValue(true);
  const fixture = TestBed.createComponent(BookOverviewListComponent);
  const list = fixture.componentInstance;
  list.parentRoute = "/library";
  return {
    fixture,
    list,
    navigate,
    root: fixture.nativeElement as HTMLElement,
  };
}
it("forwards selection and only offers pagination with results", () => {
  const { fixture, list, root } = setup();
  const selected = vi.fn(),
    more = vi.fn();
  list.itemClick.subscribe(selected);
  list.loadMore.subscribe(more);
  list.showLoadMore = true;
  fixture.detectChanges();
  expect(root.querySelector(".load-more-button-wrapper")).toBeNull();
  list.overviewItems.set([book]);
  fixture.detectChanges();
  root.querySelector<HTMLElement>("book-overview-item .card")!.click();
  root
    .querySelector<HTMLButtonElement>(".load-more-button-wrapper button")!
    .click();
  expect(selected).toHaveBeenCalledExactlyOnceWith(book.id);
  expect(more).toHaveBeenCalledOnce();
});
it("keeps unread status zero in the URL and clears advanced filters when collapsed", () => {
  const { list, navigate } = setup();
  list.changeShowAllFilterOptions();
  list.searchQueryData = {
    search: "Dune",
    language: "en",
    status: EReadingStatus.Unread,
  };
  expect(list.areAdditionalFiltersUnset).toBe(false);
  list.updateQueryParamMap();
  expect(navigate).toHaveBeenCalledWith([
    "/library",
    { language: "en", search: "Dune", status: 0 },
  ]);
  list.changeShowAllFilterOptions();
  expect(list.areAdditionalFiltersUnset).toBe(true);
  expect(navigate).toHaveBeenLastCalledWith([
    "/library",
    { language: "en", search: "Dune" },
  ]);
  list.clearSearch();
  expect(list.areFiltersUnset).toBe(true);
  expect(navigate).toHaveBeenLastCalledWith(["/library", { language: "de" }]);
});
it("requires a search term beyond language and accepts ISSN alone", () => {
  const { list } = setup();
  expect(list.bookSearchQueryIsEmpty({ search: "  ", language: "en" })).toBe(
    true,
  );
  expect(list.bookSearchQueryIsEmpty({ issn: "1234-5678" })).toBe(false);
});
