import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { APP_CONSTANTS } from "../../app.constants";
import { ETheme } from "../../core/enums/theme.enum";
import { EBookView } from "../../core/enums/bookView.enum";
import { UserSettingsService } from "../../core/services/user/userSettings.service";
import { AuthService } from "../../core/services/auth/auth.service";
import { AccountSecurity } from "./accountSecurity";
import { UserService } from "../../core/services/user/user.service";
import { Settings } from "./settings";

let settings: UserSettingsService;
let http: HttpTestingController;
const endpoint = { method: "PATCH", url: APP_CONSTANTS.API.userSettings };

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: AuthService,
        useValue: { logout: vi.fn(), endAfterSecurityChange: vi.fn() },
      },
    ],
  });
  vi.stubGlobal("localStorage", { setItem: vi.fn() });
  settings = TestBed.inject(UserSettingsService);
  http = TestBed.inject(HttpTestingController);
  settings.load();
});

afterEach(() => {
  http.verify();
  document.documentElement.classList.remove("app-dark");
  vi.unstubAllGlobals();
});

it("renders an enrollment locally, discards it on cancel and exposes logout", async () => {
  const fixture = TestBed.createComponent(AccountSecurity);
  const page = fixture.componentInstance;
  const pending = page.begin();
  http
    .expectOne(APP_CONSTANTS.API.prepareMfa)
    .flush({ ticket: "fixture", secret: "A".repeat(32) });
  await pending;
  fixture.detectChanges();
  expect(page.qr()?.size).toBeGreaterThan(20);
  expect(fixture.nativeElement.querySelector("svg.qr")).toBeTruthy();
  page.cancel();
  expect(page.enrollment()).toBeNull();
  expect(page.qr()).toBeNull();
  fixture.nativeElement.querySelector(".logout button").click();
  expect(page.auth.logout).toHaveBeenCalledOnce();
});

it("requires a fresh code and clears the local session after disabling MFA", async () => {
  TestBed.inject(UserService).set({
    id: "a",
    mail: "demo@example.org",
    name: "Test",
    mfaActive: true,
  });
  const page = TestBed.createComponent(AccountSecurity).componentInstance;
  await page.begin();
  http.expectNone(APP_CONSTANTS.API.prepareMfa);
  page.password = "fixture";
  page.code = "123";
  await page.confirm();
  http.expectNone(APP_CONSTANTS.API.configureMfa);
  page.code = "012345";
  const pending = page.confirm();
  const request = http.expectOne(APP_CONSTANTS.API.configureMfa);
  expect(request.request.body.enable).toBe(false);
  request.flush(null);
  await pending;
  expect(page.auth.endAfterSecurityChange).toHaveBeenCalledOnce();
  expect(page.code).toBe("");
  expect(page.password).toBe("");
});

it("persists view and theme separately and disables controls while saving", () => {
  const fixture = TestBed.createComponent(Settings);
  const root: HTMLElement = fixture.nativeElement;
  fixture.detectChanges();
  expect(root.querySelector("[aria-pressed=true]")?.textContent).toContain(
    "Karten",
  );
  expect(document.documentElement.classList.contains("app-dark")).toBe(true);
  root.querySelector<HTMLButtonElement>('[aria-label="Kacheln"]')!.click();
  fixture.detectChanges();
  const view = http.expectOne(endpoint);
  expect(view.request.body).toEqual({ bookView: EBookView.Grid });
  const button = root.querySelector<HTMLButtonElement>(".themes button")!;
  expect(button.disabled).toBe(true);
  view.flush(null);
  fixture.detectChanges();
  expect(settings.bookView()).toBe(EBookView.Grid);
  button.click();
  const mode = http.expectOne(endpoint);
  expect(mode.request.body).toEqual({ theme: ETheme.Light });
  mode.flush(null);
  fixture.detectChanges();
  expect(button.getAttribute("aria-pressed")).toBe("true");
  button.click();
  http.expectNone(endpoint);
  expect(settings.theme()).toBe(ETheme.Light);
  expect(document.documentElement.classList.contains("app-dark")).toBe(false);
  expect(localStorage.setItem).toHaveBeenLastCalledWith("rj-theme", "light");
  root.querySelector<HTMLButtonElement>(".themes button:last-child")!.click();
  const dark = http.expectOne(endpoint);
  expect(dark.request.body).toEqual({ theme: ETheme.Dark });
  dark.flush(null);
  expect(settings.theme()).toBe(ETheme.Dark);
});

it("rolls back failed changes and keeps the local theme usable after logout", () => {
  settings.setBookView(EBookView.List);
  http.expectOne(endpoint).flush(null, { status: 500, statusText: "Failed" });
  expect(settings.bookView()).toBe(EBookView.Card);
  settings.toggleTheme();
  http
    .expectOne(endpoint)
    .flush(null, { status: 503, statusText: "Unavailable" });
  expect(settings.theme()).toBe(ETheme.Dark);
  expect(document.documentElement.classList.contains("app-dark")).toBe(true);
  expect(localStorage.setItem).toHaveBeenLastCalledWith("rj-theme", "dark");
  settings.reset();
  settings.toggleTheme();
  expect(settings.theme()).toBe(ETheme.Light);
  http.expectNone(endpoint);
});

it("cancels a pending update when switching accounts", () => {
  settings.setBookView(EBookView.Grid);
  const pending = http.expectOne(endpoint);
  settings.reset();
  expect(pending.cancelled).toBe(true);
  settings.load({ theme: ETheme.Light, bookView: EBookView.List });
  expect(settings.saving()).toBe(false);
  expect(settings.bookView()).toBe(EBookView.List);
  expect(settings.theme()).toBe(ETheme.Light);
});
