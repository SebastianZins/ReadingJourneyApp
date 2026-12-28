import {
  withXsrfConfiguration,
  provideHttpClient,
  withInterceptors,
  HttpClient,
} from "@angular/common/http";
import {
  provideHttpClientTesting,
  HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  provideRouter,
  Router,
} from "@angular/router";
import { environment } from "../../../../environments/environment";
import { beforeEach, vi, afterEach, it, expect } from "vitest";
import { APP_CONSTANTS } from "../../../app.constants";
import { guestGuard } from "../../guards/guest.guard";
import { authGuard } from "../../guards/auth.guard";
import { MessageService } from "primeng/api";
import { firstValueFrom } from "rxjs";
import {
  developmentApiInterceptor,
  errorInterceptor,
  authInterceptor,
} from "../../interceptors/interceptors";
import { IBookSearchQuery } from "../../models/books/bookSearch/bookSearchQuery.model";
import { BookSearchService } from "../bookSearch/bookSearch.service";
import { BusyIconService } from "../busyIcon.service";
import { UserService } from "../user/user.service";
import { UserSettingsService } from "../user/userSettings.service";
import { ETheme } from "../../enums/theme.enum";
import { EBookView } from "../../enums/bookView.enum";
import { AuthService } from "./auth.service";

const user = {
  id: "1",
  name: "Test",
  mail: "test@example.org",
  mfaActive: true,
};
const settings = { bookView: EBookView.List, theme: ETheme.Light };
const success = { status: "authenticated", user, settings };
const credentials = { mail: user.mail, password: "test", rememberMe: true };
const denied = { status: 401, statusText: "Unauthorized" };
let auth: AuthService,
  http: HttpTestingController,
  client: HttpClient,
  router: Router;

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      MessageService,
      provideHttpClient(
        withXsrfConfiguration({
          cookieName: APP_CONSTANTS.SETTINGS.xsrf,
          headerName: APP_CONSTANTS.SETTINGS.header,
        }),
        withInterceptors([
          ...(environment.apiOrigin ? [developmentApiInterceptor] : []),
          errorInterceptor,
          authInterceptor,
        ]),
      ),
      provideHttpClientTesting(),
    ],
  });
  auth = TestBed.inject(AuthService);
  http = TestBed.inject(HttpTestingController);
  client = TestBed.inject(HttpClient);
  router = TestBed.inject(Router);
  vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
});

afterEach(() => http.verify());
async function start() {
  const init = auth.initialize();
  http.expectOne(APP_CONSTANTS.API.xsrf).flush(null);
  await Promise.resolve();
  http.expectOne(APP_CONSTANTS.API.check).flush(success);
  await init;
}

function guard(fn: typeof authGuard) {
  return TestBed.runInInjectionContext(() =>
    fn({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  );
}

it("guards both routes and restores the profile once", async () => {
  expect(guard(authGuard).toString()).toBe("/login");
  expect(guard(guestGuard)).toBe(true);
  await start();
  expect(TestBed.inject(UserService).currentUser()).toEqual(user);
  expect(TestBed.inject(UserSettingsService).bookView()).toBe(EBookView.List);
  expect(guard(authGuard)).toBe(true);
  expect(guard(guestGuard).toString()).toBe("/home");
});

it("keeps the app busy and waits for the restored session before authorizing a route", async () => {
  const busyIcon = TestBed.inject(BusyIconService);
  const init = auth.initialize();
  const routeAccess = expect(guard(authGuard)).resolves.toBe(true);

  expect(busyIcon.isBusy()).toBe(true);
  http.expectOne(APP_CONSTANTS.API.xsrf).flush(null);
  expect(busyIcon.isBusy()).toBe(true);
  await Promise.resolve();
  http.expectOne(APP_CONSTANTS.API.check).flush(success);

  await init;
  await routeAccess;
  expect(busyIcon.isBusy()).toBe(false);
});

it.each([
  [401, "unauthenticated"],
  [503, "unavailable"],
] as const)("handles check %i", async (status, state) => {
  const init = auth.initialize();
  http.expectOne(APP_CONSTANTS.API.xsrf).flush(null);
  await Promise.resolve();
  http
    .expectOne(APP_CONSTANTS.API.check)
    .flush(null, { status, statusText: "error" });
  await init;
  expect(auth.status()).toBe(state);
});

it("does not grant access before MFA succeeds", async () => {
  const p = auth.login(credentials);
  const req = http.expectOne(APP_CONSTANTS.API.login);
  expect(req.request.body).toEqual(credentials);
  req.flush({ status: "mfaRequired" });
  await p;
  expect(auth.isAuthenticated()).toBe(false);
  expect(router.navigateByUrl).not.toHaveBeenCalled();
  const invalid = auth.verifyMfa("111111");
  http.expectOne(APP_CONSTANTS.API.verify).flush(null, denied);
  await expect(invalid).rejects.toBeDefined();
  expect(auth.status()).toBe("mfaRequired");
  const verify = auth.verifyMfa("123456");
  http.expectOne(APP_CONSTANTS.API.verify).flush(success);
  await verify;
  expect(TestBed.inject(UserSettingsService).bookView()).toBe(EBookView.List);
  expect(auth.isAuthenticated()).toBe(true);
  expect(router.navigateByUrl).toHaveBeenCalledWith("/home", {
    replaceUrl: true,
  });
});

it("cancels the challenge only", async () => {
  const p = auth.login(credentials);
  http.expectOne(APP_CONSTANTS.API.login).flush({ status: "mfaRequired" });
  await p;
  const cancel = auth.cancelMfa();
  http.expectOne(APP_CONSTANTS.API.cancel).flush(null);
  await cancel;
  expect(auth.status()).toBe("unauthenticated");
});

it("adds XSRF to login and reports failures without refresh", async () => {
  document.cookie = APP_CONSTANTS.SETTINGS.xsrf + "=csrf; path=/";
  const busyIcon = TestBed.inject(BusyIconService);
  const toast = vi.spyOn(TestBed.inject(MessageService), "add");
  const p = auth.login(credentials);
  expect(busyIcon.isBusy()).toBe(true);
  const req = http.expectOne(APP_CONSTANTS.API.login);
  expect(req.request.headers.get(APP_CONSTANTS.SETTINGS.header)).toBe("csrf");
  expect(req.request.withCredentials).toBe(Boolean(environment.apiOrigin));
  req.flush(null, denied);
  await expect(p).rejects.toBeDefined();
  expect(busyIcon.isBusy()).toBe(false);
  expect(toast).toHaveBeenCalledOnce();
});

it("logs in directly and clears user on logout", async () => {
  const login = auth.login(credentials);
  http.expectOne(APP_CONSTANTS.API.login).flush(success);
  await login;
  const preferences = TestBed.inject(UserSettingsService);
  expect(preferences.bookView()).toBe(EBookView.List);
  expect(preferences.theme()).toBe(ETheme.Light);
  expect(auth.isAuthenticated()).toBe(true);
  const logout = auth.logout();
  http.expectOne(APP_CONSTANTS.API.logout).flush(null);
  await logout;
  expect(preferences.bookView()).toBe(EBookView.Card);
  expect(TestBed.inject(UserService).currentUser()).toBeNull();
});

const get = (id: number) =>
  firstValueFrom(client.get(APP_CONSTANTS.API_BASE + id));

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

it("refreshes the session and retries the book search after a 401", async () => {
  await start();
  const busyIcon = TestBed.inject(BusyIconService);
  const toast = vi.spyOn(TestBed.inject(MessageService), "add");
  const query: IBookSearchQuery = { title: "Dune" };
  const result = [
    {
      id: "G::dune",
      title: "Dune",
      totalPages: 412,
      authors: ["Frank Herbert"],
      categories: [],
    },
  ];
  const search = firstValueFrom(
    TestBed.inject(BookSearchService).searchForBooks(query, 0),
  );
  const outcome = expect(search).resolves.toEqual(result);
  expect(busyIcon.isBusy()).toBe(true);

  const initial = http.expectOne({
    method: "POST",
    url: APP_CONSTANTS.API.search,
  });
  expect(initial.request.body).toEqual({ ...query, page: 0 });
  initial.flush(null, denied);
  http
    .expectOne({ method: "POST", url: APP_CONSTANTS.API.refresh })
    .flush(null);
  await tick();
  expect(busyIcon.isBusy()).toBe(true);

  const retry = http.expectOne({
    method: "POST",
    url: APP_CONSTANTS.API.search,
  });
  expect(retry.request.body).toEqual({ ...query, page: 0 });
  retry.flush(result);
  await outcome;
  expect(busyIcon.isBusy()).toBe(false);
  expect(toast).not.toHaveBeenCalled();
});

it("shares refresh, retries FIFO and skips cancelled requests", async () => {
  await start();
  const all = [get(1), get(2)];
  http.expectOne(APP_CONSTANTS.API_BASE + "1").flush(null, denied);
  http.expectOne(APP_CONSTANTS.API_BASE + "2").flush(null, denied);
  client
    .get(APP_CONSTANTS.API_BASE + "cancelled")
    .subscribe()
    .unsubscribe();
  all.push(get(3));
  http.expectNone(APP_CONSTANTS.API_BASE + "3");
  http.expectOne(APP_CONSTANTS.API.refresh).flush(null);
  await tick();
  all.push(get(4));
  for (let id = 1; id <= 4; id++) {
    http.expectNone(APP_CONSTANTS.API_BASE + (id + 1));
    http.expectOne(APP_CONSTANTS.API_BASE + id).flush(id);
    await tick();
  }
  expect(await Promise.all(all)).toEqual([1, 2, 3, 4]);
});

it("rejects all jobs and logs out on refresh failure", async () => {
  await start();
  const a = get(1);
  http.expectOne(APP_CONSTANTS.API_BASE + "1").flush(null, denied);
  const results = Promise.allSettled([a, get(2)]);
  http.expectOne(APP_CONSTANTS.API.refresh).flush(null, denied);
  expect((await results).every((r) => r.status === "rejected")).toBe(true);
  http.expectOne(APP_CONSTANTS.API.logout).flush(null);
  expect(auth.isAuthenticated()).toBe(false);
});

it("does not refresh twice on a late 401", async () => {
  await start();
  const both = Promise.all([get(1), get(2)]);
  const late = http.expectOne(APP_CONSTANTS.API_BASE + "2");
  http.expectOne(APP_CONSTANTS.API_BASE + "1").flush(null, denied);
  http.expectOne(APP_CONSTANTS.API.refresh).flush(null);
  await tick();
  http.expectOne(APP_CONSTANTS.API_BASE + "1").flush(1);
  await tick();
  late.flush(null, denied);
  http.expectOne(APP_CONSTANTS.API_BASE + "2").flush(2);
  await both;
});

it("stops after one retry", async () => {
  await start();
  const a = get(1);
  http.expectOne(APP_CONSTANTS.API_BASE + "1").flush(null, denied);
  http.expectOne(APP_CONSTANTS.API.refresh).flush(null);
  await tick();
  http.expectOne(APP_CONSTANTS.API_BASE + "1").flush(null, denied);
  await expect(a).rejects.toBeDefined();
  http.expectOne(APP_CONSTANTS.API.logout).flush(null);
});

it("cannot restore access after logout while refreshing", async () => {
  await start();
  const a = get(1);
  http.expectOne(APP_CONSTANTS.API_BASE + "1").flush(null, denied);
  const out = auth.logout();
  http.expectOne(APP_CONSTANTS.API.logout).flush(null);
  http.expectOne(APP_CONSTANTS.API.refresh).flush(null);
  await expect(a).rejects.toBeDefined();
  await out;
  expect(auth.isAuthenticated()).toBe(false);
});

it("registers without creating a session or intercepting a failed signup", async () => {
  const data = {
    name: user.name,
    mail: user.mail,
    password: "ein langes Passwort",
  };
  const pending = auth.register(data);
  const req = http.expectOne(APP_CONSTANTS.API.register);
  expect(req.request.method).toBe("POST");
  expect(req.request.body).toEqual(data);
  req.flush(null, { status: 204, statusText: "No Content" });
  await pending;
  expect(auth.isAuthenticated()).toBe(false);
  const failed = auth.register(data);
  http.expectOne(APP_CONSTANTS.API.register).flush(null, denied);
  await expect(failed).rejects.toBeDefined();
  http.expectNone(APP_CONSTANTS.API.refresh);
});

it.each([
  [401, "unauthenticated"],
  [503, "unavailable"],
])(
  "resolves session check %s without granting access",
  async (status, state) => {
    const init = auth.initialize();
    http.expectOne(APP_CONSTANTS.API.xsrf).flush(null);
    await Promise.resolve();
    http
      .expectOne(APP_CONSTANTS.API.check)
      .flush(null, { status, statusText: "Failed" });
    await init;
    expect(auth.status()).toBe(state);
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.pendingInitialization).toBeUndefined();
    expect(TestBed.inject(BusyIconService).isBusy()).toBe(false);
  },
);

it("resumes only a local NFC book after MFA", async () => {
  vi.spyOn(router, "url", "get").mockReturnValue("/login?nfcBook=G%3A%3Adune");
  const login = auth.login(credentials);
  http.expectOne(APP_CONSTANTS.API.login).flush({ status: "mfaRequired" });
  await login;
  expect(router.navigateByUrl).not.toHaveBeenCalled();
  const verify = auth.verifyMfa("123456");
  http.expectOne(APP_CONSTANTS.API.verify).flush(success);
  await verify;
  expect(vi.mocked(router.navigateByUrl).mock.calls[0][0].toString()).toBe(
    "/nfc/G::dune",
  );
});

it("ignores arbitrary redirect targets on login", async () => {
  vi.spyOn(router, "url", "get").mockReturnValue(
    "/login?nfcBook=https://example.com",
  );
  const login = auth.login(credentials);
  http.expectOne(APP_CONSTANTS.API.login).flush(success);
  await login;
  expect(router.navigateByUrl).toHaveBeenCalledWith("/home", {
    replaceUrl: true,
  });
});
