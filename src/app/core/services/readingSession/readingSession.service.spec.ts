import {
  provideHttpClientTesting,
  HttpTestingController,
} from "@angular/common/http/testing";
import { ReadingSessionService } from "./readingSession.service";
import { describe, beforeEach, afterEach, it, expect } from "vitest";
import { provideHttpClient } from "@angular/common/http";
import { APP_CONSTANTS } from "../../../app.constants";
import { BusyIconService } from "../busyIcon.service";
import { TestBed } from "@angular/core/testing";
import { firstValueFrom } from "rxjs";

describe("ReadingSessionService", () => {
  let http: HttpTestingController;
  let readingSessions: ReadingSessionService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    readingSessions = TestBed.inject(ReadingSessionService);
  });

  afterEach(() => http.verify());

  it("retrieves home data with one authenticated API request",async()=>{
    const result=firstValueFrom(readingSessions.home());
    const response={session:null,sessionBook:null,books:[]};
    http.expectOne({method:"GET",url:APP_CONSTANTS.API.readingSession+"/home"}).flush(response);
    expect(await result).toEqual(response);
  });

  it("posts the reading session filter using the provider book ID", async () => {
    const query = { bookId: "G::dune", onlyRunning: true };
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
      bookId: "G::dune",
      userId: "owner-id",
      createdAt: 10,
      updatedAt: 20,
      sessionStart: 10,
      sessionStartPage: 0,
      sessionEnd: null,
      sessionEndPage: null,
      pagesRead: 2,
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
  it("deletes the requested session and releases busy state on error", async () => {
    const result = firstValueFrom(readingSessions.deleteSession("a&b"));
    const request = http.expectOne({
      method: "DELETE",
      url: APP_CONSTANTS.API.readingSession + "?sessionId=a%26b",
    });
    expect(request.request.body).toBeNull();
    request.flush(null, { status: 404, statusText: "Missing" });
    await expect(result).rejects.toMatchObject({ status: 404 });
    expect(TestBed.inject(BusyIconService).isBusy()).toBe(false);
  });
});
