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

const updateRating = vi.fn(),
  updateComment = vi.fn(),
  removeFromLibrary = vi.fn();
beforeEach(() => {
  for (const action of [updateRating, updateComment, removeFromLibrary])
    action.mockReset().mockReturnValue(of(undefined));
  getBookDetails.mockReset();
  addToLibrary.mockReset().mockReturnValue(of(undefined));
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      { provide: AuthService, useValue: { isAuthenticated: () => true } },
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
  ["Lesen", true],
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

  expect(addToLibrary).toHaveBeenCalledExactlyOnceWith(book, reading);
  await harness.fixture.whenStable();
  expect(harness.routeNativeElement?.textContent).toContain(
    "Aus Bibliothek löschen",
  );
  expect(
    Array.from(harness.routeNativeElement!.querySelectorAll("button")).some(
      (button) => button.textContent?.trim() === "Lesen",
    ),
  ).toBe(!reading);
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
