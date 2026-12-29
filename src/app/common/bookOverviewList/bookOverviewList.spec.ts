import { BookSort, searchSortFields } from "../../core/models/books/bookSort";
import { signal } from "@angular/core";
import { UserSettingsService } from "../../core/services/user/userSettings.service";
import { EBookView } from "../../core/enums/bookView.enum";
import { ETheme } from "../../core/enums/theme.enum";
import { By } from "@angular/platform-browser";
import { Tooltip } from "primeng/tooltip";
import { Select } from "primeng/select";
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
it("keeps temporary changes local and restores the default on re-entry", () => {
  const { fixture, list, root, navigate } = setup();
  const settings = TestBed.inject(UserSettingsService);
  settings.load({ theme: ETheme.Dark, bookView: EBookView.List });
  const save = vi.spyOn(settings, "setBookView");
  fixture.componentRef.setInput("overviewItems", signal([book]));
  fixture.detectChanges();
  expect(
    root.querySelector('[aria-label="Karten"]')?.getAttribute("aria-pressed"),
  ).toBe("true");
  root.querySelector<HTMLButtonElement>('[aria-label="Kacheln"]')!.click();
  list.onSearch();
  fixture.componentRef.setInput("overviewItems", signal([book, book]));
  fixture.detectChanges();
  expect(root.querySelectorAll(".cover-only")).toHaveLength(2);
  expect(save).not.toHaveBeenCalled();
  expect(navigate).not.toHaveBeenCalled();
  fixture.destroy();
  const next = TestBed.createComponent(BookOverviewListComponent);
  next.componentRef.setInput("overviewItems", signal([book]));
  next.detectChanges();
  expect(next.nativeElement.querySelector(".list-view .compact")).toBeTruthy();
});

it("only shows view controls in the filter footer when there are results", () => {
  const { fixture, root } = setup();
  fixture.detectChanges();
  expect(root.querySelector("book-view-selector")).toBeNull();
  fixture.componentRef.setInput("overviewItems", signal([book]));
  fixture.detectChanges();
  const footer = root.querySelector(".search-wrapper > .filter-footer")!;
  expect(footer.querySelectorAll("book-view-selector button")).toHaveLength(3);
  const buttons = fixture.debugElement.queryAll(
    By.css("book-view-selector button"),
  );
  expect(
    buttons.map((button) => button.injector.get(Tooltip).content()),
  ).toEqual(["Karten", "Kacheln", "Liste"]);
  const expand = footer.querySelector<HTMLButtonElement>("button")!;
  expect(expand.textContent).toContain("Mehr Suchoptionen");
  expand.click();
  fixture.detectChanges();
  expect(expand.getAttribute("aria-expanded")).toBe("true");
  expect(expand.textContent).toContain("Weniger Suchoptionen");
  expect(footer.previousElementSibling?.classList.contains("filter-grid")).toBe(
    true,
  );
  fixture.componentRef.setInput("overviewItems", signal([]));
  fixture.detectChanges();
  expect(root.querySelector("book-view-selector")).toBeNull();
  expect(footer.contains(expand)).toBe(true);
});

it("forwards selection and only offers pagination with results", () => {
  const { fixture, list, root } = setup();
  const selected = vi.fn(),
    more = vi.fn();
  list.itemClick.subscribe(selected);
  list.loadMore.subscribe(more);
  list.showLoadMore = true;
  fixture.detectChanges();
  expect(root.querySelector(".load-more-button-wrapper")).toBeNull();
  fixture.componentRef.setInput("overviewItems", signal([book]));
  fixture.detectChanges();
  root.querySelector<HTMLElement>("book-overview-item .card")!.click();
  root
    .querySelector<HTMLButtonElement>(".load-more-button-wrapper button")!
    .click();
  expect(selected).toHaveBeenCalledExactlyOnceWith(book.id);
  expect(more).toHaveBeenCalledOnce();
});
it("offers all reading statuses and sends numeric zero and clear events", async () => {
  const { fixture, list } = setup();
  const changes: (EReadingStatus | undefined | null)[] = [];
  list.searchBooks.subscribe((query) => changes.push(query.status));
  list.changeShowAllFilterOptions();
  fixture.detectChanges();
  await fixture.whenStable();
  const select = fixture.debugElement
    .queryAll(By.directive(Select))
    .map((element) => element.componentInstance as Select)
    .find((component) => component.inputId() === "status")!;
  expect(select.options()).toEqual([
    { value: EReadingStatus.Unread, label: "Ungelesen" },
    { value: EReadingStatus.Reading, label: "Am Lesen" },
    { value: EReadingStatus.Paused, label: "Pausiert" },
    { value: EReadingStatus.Canceled, label: "Abgebrochen" },
    { value: EReadingStatus.Finished, label: "Gelesen" },
  ]);
  select.onOptionSelect(new MouseEvent("click"), select.options()![0]);
  expect(changes).toEqual([EReadingStatus.Unread]);
  select.clear(new MouseEvent("click"));
  expect(changes).toEqual([EReadingStatus.Unread, null]);
});

it("stores both sort controls with the applied filters, independently of draft edits", () => {
  const { list, navigate } = setup();
  list.sorting = new BookSort(searchSortFields);
  list.sorting.orderBy.set("publishedDate");
  list.sorting.orderAscending.set(false);
  list.searchQueryData = { title: "draft" };
  list.updateQueryParamMap({ title: "applied", status: EReadingStatus.Unread });
  expect(navigate).toHaveBeenCalledWith([
    "/library",
    {
      title: "applied",
      status: 0,
      orderBy: "publishedDate",
      orderAscending: false,
    },
  ]);
});

it("keeps unread status zero in the URL and clears advanced filters when collapsed", () => {
  const { list, navigate } = setup();
  list.searchBooks.subscribe(() => list.updateQueryParamMap());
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

it("runs a scan as a fresh identifier search", async () => {
  const { list, fixture, root } = setup();
  fixture.detectChanges();
  expect(
    root.querySelector("barcode-scanner + p-iconfield input"),
  ).not.toBeNull();
  expect(
    root.querySelector('barcode-scanner button svg[data-p-icon="barcode"]'),
  ).not.toBeNull();
  const search = vi.fn();
  list.searchBooks.subscribe(search);
  list.searchQueryData = { title: "old", language: "de" };
  await list.onScan({ issn: "12345679" });
  expect(search).toHaveBeenCalledWith({ issn: "12345679" });
  expect(list.showAllFilterOptions()).toBe(true);
});

it("uses the formatted ISBN in the search bar for all book scans", async () => {
  const { list, fixture } = setup();
  fixture.detectChanges();
  const search = vi.fn();
  list.searchBooks.subscribe(search);
  await list.onScan({ isbn: "9780441172719" });
  expect(search).toHaveBeenCalledExactlyOnceWith({
    search: "978-0-441-17271-9",
  });
});
