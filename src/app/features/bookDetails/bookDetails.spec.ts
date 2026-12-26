import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { of } from "rxjs";
import { beforeEach, expect, it, vi } from "vitest";
import { routes } from "../../app.routes";
import { IBookData } from "../../core/models/book/bookData.model";
import { AuthService } from "../../core/services/auth/auth.service";
import { BookSearchService } from "../../core/services/bookSearch.service";
import { LibraryService } from "../../core/services/library/library.service";
import { BookDetails } from "./bookDetails";

const book: IBookData = {
  id: "G::dune",
  googleId: "dune",
  kind: "books#volume",
  googleEtag: "volume-version",
  title: "Dune",
  subtitle: "Der Wüstenplanet",
  authors: ["Frank Herbert", "Brian Herbert"],
  publisher: "Heyne",
  publishedDate: "1965",
  description: "<p>Ein Roman über <em>Arrakis</em>.</p>",
  isbn10: "0441172717",
  isbn13: "9780441172719",
  pageCount: 412,
  printType: "BOOK",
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

beforeEach(() => {
  getBookDetails.mockReset();
  addToLibrary.mockReset().mockReturnValue(of(undefined));
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      { provide: AuthService, useValue: { isAuthenticated: () => true } },
      { provide: BookSearchService, useValue: { getBookDetails } },
      { provide: LibraryService, useValue: { addToLibrary } },
    ],
  });
});

it("resolves and renders the book for the route ID", async () => {
  getBookDetails.mockReturnValue(of(book));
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
    "Buch",
    "Nicht als Erwachseneninhalt eingestuft",
    "9780441172719",
    "0441172717",
  ]);
  expect(page?.textContent).not.toContain(book.googleEtag);
  expect(page?.textContent).not.toContain(book.categories?.[0]);
  expect(page?.querySelector("img")?.getAttribute("src")).toBe(
    "https://books.google.com/dune",
  );
});

it.each([
  ["In Bibliothek", false],
  ["Lesen", true],
])("saves the book when clicking %s", async (label, reading) => {
  getBookDetails.mockReturnValue(of(book));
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
});

it("shows the book placeholder when the thumbnail fails to load", async () => {
  getBookDetails.mockReturnValue(of(book));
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
    getBookDetails.mockReturnValue(of({ ...book, thumbnail } as IBookData));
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
