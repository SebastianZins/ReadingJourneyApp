import {
  provideHttpClientTesting,
  HttpTestingController,
} from "@angular/common/http/testing";
import { IBookDetails } from "../../models/books/bookSearch/bookDetails.model";
import { describe, beforeEach, afterEach, it, expect } from "vitest";
import { EReadingStatus } from "../../enums/readingStatus.enum";
import { provideHttpClient } from "@angular/common/http";
import { APP_CONSTANTS } from "../../../app.constants";
import { BusyIconService } from "../busyIcon.service";
import { LibraryService } from "./library.service";
import { TestBed } from "@angular/core/testing";
import { firstValueFrom } from "rxjs";

const book: IBookDetails = {
  id: "G::dune",
  title: "Dune",
  totalPages: 412,
  authors: ["Frank Herbert"],
  categories: ["Fiction"],
  thumbnail: "https://books.google.com/dune",
  rating: 4,
  comment: "Great",
};

describe("LibraryService", () => {
  let http: HttpTestingController;
  let library: LibraryService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    library = TestBed.inject(LibraryService);
  });

  afterEach(() => http.verify());

  it("posts filters and sort options and tracks the library search until completion", async () => {
    const busy = TestBed.inject(BusyIconService);
    const query = {
      status: EReadingStatus.Unread,
      author: "Herbert",
      search: "Dune",
    };
    const result = firstValueFrom(
      library.getLibraryItems("title", false, query),
    );
    const request = http.expectOne({
      method: "POST",
      url: APP_CONSTANTS.API_BASE + "library/books",
    });
    expect(request.request.body).toEqual({
      ...query,
      orderBy: "title",
      orderAscending: false,
    });
    expect(busy.isBusy()).toBe(true);

    const books = [
      { ...book, created: 10, updated: 20, status: EReadingStatus.Unread },
    ];
    request.flush(books);
    expect(await result).toEqual(books);
    expect(busy.isBusy()).toBe(false);
  });

  it("encodes provider IDs in library requests", async () => {
    const result = firstValueFrom(library.removeFromLibrary("a&b"));
    const request = http.expectOne({
      method: "DELETE",
      url: APP_CONSTANTS.API_BASE + "library/remove?id=a%26b",
    });
    request.flush(null, { status: 200, statusText: "OK" });
    await result;
  });

  it("uses the provider ID to get a single library entry", async () => {
    const result = firstValueFrom(library.getLibraryItem(book.id));
    const request = http.expectOne({
      method: "GET",
      url: APP_CONSTANTS.API_BASE + "library/book?id=" + book.id,
    });
    request.flush(null);
    expect(await result).toBeNull();
  });

  it.each([
    [false, EReadingStatus.Unread],
    [true, EReadingStatus.Reading],
  ])("saves a book via PUT with reading=%s", async (reading, status) => {
    const result = firstValueFrom(library.addToLibrary(book, reading));
    const request = http.expectOne({
      method: "PUT",
      url: APP_CONSTANTS.API_BASE + "library/book",
    });
    expect(request.request.body).toEqual({
      ...book,
      status,
    });
    request.flush(null, { status: 200, statusText: "OK" });
    await result;
  });

  it("hides a book via PATCH", async () => {
    const result = firstValueFrom(library.hideFromLibrary(book.id));
    const request = http.expectOne({
      method: "PATCH",
      url: APP_CONSTANTS.API_BASE + "library/hide?id=" + book.id,
    });
    expect(request.request.body).toBeNull();
    request.flush(null, { status: 200, statusText: "OK" });
    await result;
  });

  it("sends a library rating as a query parameter", async () => {
    const result = firstValueFrom(library.updateRating(book.id, 4));
    const request = http.expectOne({
      method: "PATCH",
      url:
        APP_CONSTANTS.API_BASE + "library/rating?id=" + book.id + "&rating=4",
    });
    expect(request.request.body).toBeNull();
    request.flush(null, { status: 200, statusText: "OK" });
    await result;
  });

  it("shows a hidden book and encodes comments separately", async () => {
    const show = firstValueFrom(library.showInLibrary(book.id));
    http
      .expectOne({
        method: "PATCH",
        url: APP_CONSTANTS.API_BASE + "library/show?id=" + book.id,
      })
      .flush(null);
    await show;
    const comment = firstValueFrom(library.updateComment(book.id, "A & B"));
    const request = http.expectOne({
      method: "PATCH",
      url:
        APP_CONSTANTS.API_BASE +
        "library/comment?id=" +
        book.id +
        "&comment=A%20%26%20B",
    });
    expect(request.request.body).toBeNull();
    request.flush(null);
    await comment;
  });
});
