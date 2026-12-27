import { HttpService } from "./http.service";
import { TestBed } from "@angular/core/testing";
import { provideHttpClient, HttpParams } from "@angular/common/http";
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

it.each(["GET", "POST", "PUT", "PATCH", "DELETE"] as const)(
  "sends %s with timeout, parameters and correct body",
  async (method) => {
    const client = TestBed.inject(HttpService);
    const params = new HttpParams().set("id", "a&b");
    const body = { value: 42 };
    const calls = {
      GET: () => client.get("/test", params),
      POST: () => client.post("/test", body, params),
      PUT: () => client.create("/test", body, params),
      PATCH: () => client.patch("/test", body, params),
      DELETE: () => client.delete("/test", params, body),
    };
    const result = firstValueFrom(calls[method]());
    const request = http.expectOne({ method, url: "/test?id=a%26b" });
    expect(request.request.timeout).toBe(APP_CONSTANTS.SETTINGS.timeout);
    expect(request.request.body).toEqual(method === "GET" ? null : body);
    request.flush({ ok: true });
    await expect(result).resolves.toEqual({ ok: true });
  },
);
it("propagates errors for a bodyless post", async () => {
  const result = firstValueFrom(TestBed.inject(HttpService).post("/test"));
  const req = http.expectOne("/test");
  expect(req.request.body).toBeNull();
  req.flush({ reason: "conflict" }, { status: 409, statusText: "Conflict" });
  await expect(result).rejects.toMatchObject({
    status: 409,
    error: { reason: "conflict" },
  });
});
