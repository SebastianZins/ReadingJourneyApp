import {
  provideHttpClientTesting,
  HttpTestingController,
} from "@angular/common/http/testing";
import { describe, beforeEach, afterEach, it, expect } from "vitest";
import { ReadingSessionService } from "../readingSession.service";
import { EReadingStatus } from "../../enums/readingStatus.enum";
import { IBookData } from "../../models/book/bookData.model";
import { provideHttpClient } from "@angular/common/http";
import { APP_CONSTANTS } from "../../../app.constants";
import { BusyIconService } from "../busyIcon.service";
import { LibraryService } from "./library.service";
import { TestBed } from "@angular/core/testing";
import { firstValueFrom } from "rxjs";

const book: IBookData = {
  id: "G::dune",
  title: "Dune",
  pageCount: 412,
  googleId: "dune",
};

describe("Library and reading session API clients", () => {
  let http: HttpTestingController;
  let library: LibraryService;
  let readingSessions: ReadingSessionService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    library = TestBed.inject(LibraryService);
    readingSessions = TestBed.inject(ReadingSessionService);
  });

  afterEach(() => http.verify());

  it("posts provider IDs and tracks the library search until completion", async () => {
    const busy = TestBed.inject(BusyIconService);
    const query = { ids: [book.id], skip: 5, search: "Dune" };
    const result = firstValueFrom(library.getLibraryItems(query));
    const request = http.expectOne({
      method: "POST",
      url: APP_CONSTANTS.API_BASE + "library/books",
    });
    expect(request.request.body).toEqual(query);
    expect(busy.isBusy()).toBe(true);

    const books = [{ bookId: book.id, status: EReadingStatus.Paused }];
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
      bookId: book.id,
      totalPages: book.pageCount,
      title: book.title,
      authors: [],
      categories: [],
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

  it("posts the reading session filter using the internal library item ID", async () => {
    const query = { bookId: "entry-id", onlyPaused: true };
    const result = firstValueFrom(readingSessions.getSessions(query));
    const request = http.expectOne({
      method: "POST",
      url: APP_CONSTANTS.API_BASE + "readingSession",
    });
    expect(request.request.body).toEqual(query);
    request.flush([]);
    expect(await result).toEqual([]);
  });

  it("maps a missing session to null", async () => {
    const result = firstValueFrom(readingSessions.getSession("session-id"));
    const request = http.expectOne({
      method: "GET",
      url: APP_CONSTANTS.API_BASE + "readingSession?sessionId=session-id",
    });
    request.flush(null);
    expect(await result).toBeNull();
  });

  it("updates a reading session using the version returned by the API", async () => {
    const session = {
      id: "session-id",
      bookId: "entry-id",
      userId: "owner-id",
      createdAt: 10,
      updatedAt: 20,
      sessionStart: 10,
      sessionStartPage: 0,
      sessionEnd: null,
      sessionEndPage: null,
      isPaused: true,
    };
    const result = firstValueFrom(readingSessions.updateSession(session));
    const request = http.expectOne({
      method: "PATCH",
      url: APP_CONSTANTS.API_BASE + "readingSession",
    });
    expect(request.request.body).toEqual(session);
    request.flush(null, { status: 200, statusText: "OK" });
    await result;
  });
});
