import { BookSearchService } from "./bookSearch.service";
import { BusyIconService } from "../busyIcon.service";
import { TestBed } from "@angular/core/testing";
import { provideHttpClient } from "@angular/common/http";
import {
  provideHttpClientTesting,
  HttpTestingController,
} from "@angular/common/http/testing";
import { beforeEach, afterEach, it, expect } from "vitest";
import { firstValueFrom } from "rxjs";
import { APP_CONSTANTS } from "../../../app.constants";
let http: HttpTestingController;
beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  http = TestBed.inject(HttpTestingController);
});
afterEach(() => http.verify());

it("posts a separate page without mutating filters and returns the book array", async () => {
  const query = Object.freeze({ title: "Dune", language: "en" });
  const result = firstValueFrom(
    TestBed.inject(BookSearchService).searchForBooks(query, 2),
  );
  const request = http.expectOne({
    method: "POST",
    url: APP_CONSTANTS.API_BASE + "search/search",
  });
  expect(request.request.body).toEqual({ ...query, page: 2 });
  const books = [
    {
      id: "G::x",
      title: "Dune",
      totalPages: 400,
      authors: ["Herbert"],
      categories: [],
    },
  ];
  request.flush(books);
  await expect(result).resolves.toEqual(books);
});
it("encodes volume IDs and releases the busy indicator when cancelled", () => {
  const busy = TestBed.inject(BusyIconService);
  const sub = TestBed.inject(BookSearchService)
    .getBookDetails("G::x&y")
    .subscribe();
  const req = http.expectOne({
    method: "GET",
    url: APP_CONSTANTS.API_BASE + "search/details?id=G::x%26y",
  });
  expect(busy.isBusy()).toBe(true);
  sub.unsubscribe();
  expect(req.cancelled).toBe(true);
  expect(busy.isBusy()).toBe(false);
});
