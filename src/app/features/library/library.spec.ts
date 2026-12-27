import { ComponentFixture, TestBed } from "@angular/core/testing";
import { describe, beforeEach, it, expect, vi } from "vitest";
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
    component.orderBy.set("title");
    component.orderAscending.set(false);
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
