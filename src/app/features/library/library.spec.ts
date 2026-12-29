import { ComponentFixture, TestBed } from "@angular/core/testing";
import { describe, beforeEach, it, expect, vi } from "vitest";
import { Select } from "primeng/select";
import { By } from "@angular/platform-browser";
import { LibraryComponent } from "./library";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { of, throwError } from "rxjs";
import { LibraryService } from "../../core/services/library/library.service";
import { EReadingStatus } from "../../core/enums/readingStatus.enum";

describe("Library", () => {
  const getLibraryItems = vi.fn();
  let component: LibraryComponent;
  let fixture: ComponentFixture<LibraryComponent>;

  beforeEach(async () => {
    getLibraryItems.mockReset().mockReturnValue(of([]));
    await TestBed.configureTestingModule({
      imports: [LibraryComponent],
      providers: [
        provideRouter([{ path: "library", component: LibraryComponent }]),
        { provide: LibraryService, useValue: { getLibraryItems } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LibraryComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("passes library sort options to the advanced controls and reloads without a search term", async () => {
    const controls = () =>
      fixture.debugElement
        .queryAll(By.directive(Select))
        .map((element) => element.componentInstance as Select);
    expect(controls()).toHaveLength(0);
    component.bookOverviewList.changeShowAllFilterOptions();
    fixture.detectChanges();
    await fixture.whenStable();
    const fields = controls().find((input) => input.inputId() === "orderBy")!;
    const directions = controls().find(
      (input) => input.inputId() === "orderAscending",
    )!;
    const options = fields.options()!;
    expect(options.map((option) => option.value)).toEqual(
      expect.arrayContaining([
        "createdAt",
        "updatedAt",
        "lastRead",
        "publishedDate",
      ]),
    );
    expect(options.map((option) => option.value)).not.toContain("relevance");
    vi.spyOn(
      component.bookOverviewList,
      "updateQueryParamMap",
    ).mockImplementation(() => {});
    fields.onOptionSelect(
      new MouseEvent("click"),
      options.find((option) => option.value === "lastRead"),
    );
    expect(getLibraryItems).toHaveBeenLastCalledWith("lastRead", true, {});
    directions.onOptionSelect(
      new MouseEvent("click"),
      directions.options()![1],
    );
    expect(getLibraryItems).toHaveBeenLastCalledWith("lastRead", false, {});
  });

  it("searches the library by formatted barcode without old filters", async () => {
    component.bookOverviewList.searchQueryData = {
      title: "old",
      language: "de",
    };
    await component.bookOverviewList.onScan({ isbn: "9780441172719" });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector(".scan-field input").value).toBe(
      "978-0-441-17271-9",
    );
    expect(getLibraryItems).toHaveBeenLastCalledWith("createdAt", true, {
      search: "978-0-441-17271-9",
    });
  });
  it("restores sorting without filters from the route", async () => {
    const harness = await RouterTestingHarness.create();
    const library = await harness.navigateByUrl(
      "/library;orderBy=updatedAt;orderAscending=false",
      LibraryComponent,
    );
    expect(library.showAllFilterOptions()).toBe(true);
    expect(getLibraryItems).toHaveBeenLastCalledWith("updatedAt", false, {});
  });

  it("loads the full library in creation order", () => {
    expect(fixture.nativeElement.querySelector("h1").textContent).toBe(
      "Bibliothek",
    );
    expect(getLibraryItems).toHaveBeenCalledExactlyOnceWith(
      "createdAt",
      true,
      {},
    );
    expect(component.overviewItems()).toEqual([]);
  });

  it("renders matching books and clears stale results on failure", async () => {
    getLibraryItems
      .mockReturnValueOnce(
        of([
          {
            id: "G::dune",
            title: "Dune",
            authors: ["Herbert"],
            categories: [],
            totalPages: 400,
          },
        ]),
      )
      .mockReturnValueOnce(throwError(() => new Error("offline")));
    vi.spyOn(
      component.bookOverviewList,
      "updateQueryParamMap",
    ).mockImplementation(() => {});
    component.sorting.orderBy.set("title");
    component.sorting.orderAscending.set(false);
    component.onSearch({ author: "Herbert" });
    await fixture.whenStable();
    expect(getLibraryItems).toHaveBeenLastCalledWith("title", false, {
      author: "Herbert",
    });
    expect(fixture.nativeElement.querySelector("h2").textContent).toBe("Dune");
    component.onSearch({ title: "Other" });
    expect(component.overviewItems()).toBeUndefined();
  });
  it("restores unread status even without free text", async () => {
    const harness = await RouterTestingHarness.create();
    const library = await harness.navigateByUrl(
      "/library;status=0",
      LibraryComponent,
    );
    expect(library.query().status).toBe(EReadingStatus.Unread);
    expect(library.showAllFilterOptions()).toBe(true);
  });
  it("restores the reading status from the route", async () => {
    const harness = await RouterTestingHarness.create();
    const library = await harness.navigateByUrl(
      "/library;search=Dune;status=1",
      LibraryComponent,
    );
    expect(library.query().status).toBe(EReadingStatus.Reading);
  });
});
