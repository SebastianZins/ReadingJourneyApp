import { ReadingSessionService } from "./core/services/readingSession/readingSession.service";
import { of } from "rxjs";
import { AuthService } from "./core/services/auth/auth.service";
import { vi, beforeEach, afterEach, it, expect } from "vitest";
import { ThemeService } from "./core/services/theme.service";
import { BusyIconService } from "./core/services/busyIcon.service";
import { UserService } from "./core/services/user/user.service";
import { provideRouter, Router } from "@angular/router";
import { APP_CONSTANTS } from "./app.constants";
import { By } from "@angular/platform-browser";
import { Tooltip } from "primeng/tooltip";
import { TestBed } from "@angular/core/testing";
import { Login } from "./features/login/login";
import { MessageService } from "primeng/api";
import { Home } from "./features/home/home";
import { signal } from "@angular/core";
import { Subject } from "rxjs";
import { App } from "./app";

const status = signal("unauthenticated");

const auth = {
  status,
  login: vi.fn(),
  verifyMfa: vi.fn(),
  cancelMfa: vi.fn(),
  logout: vi.fn(),
};

beforeEach(() => {
  status.set("unauthenticated");
  vi.clearAllMocks();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: ReadingSessionService,
        useValue: {
          home: () => of({ books: [], session: null, sessionBook: null }),
        },
      },
      MessageService,
      { provide: AuthService, useValue: auth },
    ],
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.classList.remove("app-dark");
});

it("renders the shell and switches themes", () => {
  vi.stubGlobal("localStorage", { setItem: vi.fn() });
  document.documentElement.classList.add("app-dark");
  const f = TestBed.createComponent(App);
  f.detectChanges();
  f.nativeElement.querySelector("button").click();
  expect(TestBed.inject(ThemeService).dark()).toBe(false);
  expect(localStorage.setItem).toHaveBeenCalledWith(
    APP_CONSTANTS.SETTINGS.theme,
    "light",
  );
  status.set("unavailable");
  f.detectChanges();
  expect(
    f.nativeElement.querySelector('[role="alert"]')?.textContent,
  ).toContain("Erneut versuchen");
});

it("shows the busy overlay until every subscribed observable has settled", () => {
  const fixture = TestBed.createComponent(App);
  const busyIcon = TestBed.inject(BusyIconService);
  const first = new Subject<void>();
  const second = new Subject<void>();
  const pending = busyIcon.track(first);
  const overlay = () =>
    fixture.nativeElement.querySelector(
      '[role="status"][aria-label="Wird geladen"]',
    );

  fixture.detectChanges();
  const main: HTMLElement = fixture.nativeElement.querySelector("main");
  expect(overlay()).toBeNull();
  expect(main.getAttribute("aria-busy")).toBe("false");

  pending.subscribe();
  const cancelled = busyIcon.track(second).subscribe();
  fixture.detectChanges();
  expect(overlay()).not.toBeNull();
  expect(main.getAttribute("aria-busy")).toBe("true");

  first.complete();
  fixture.detectChanges();
  expect(overlay()).not.toBeNull();

  second.next();
  fixture.detectChanges();
  expect(overlay()).not.toBeNull();

  cancelled.unsubscribe();
  fixture.detectChanges();
  expect(overlay()).toBeNull();
  expect(main.getAttribute("aria-busy")).toBe("false");
});

it("validates credentials, prevents double submit and clears password", async () => {
  const f = TestBed.createComponent(Login);
  f.detectChanges();
  const c = f.componentInstance;
  expect(f.nativeElement.querySelector("button").disabled).toBe(true);
  const data = { mail: "a@b.de", password: "abc", rememberMe: true };
  c.form.setValue(data);
  await Promise.all([c.login(), c.login()]);
  expect(auth.login).toHaveBeenCalledExactlyOnceWith(data);
  expect(c.form.controls.password.value).toBe("");
});

it("only submits six digits and allows cancellation", async () => {
  status.set("mfaRequired");
  const f = TestBed.createComponent(Login);
  f.detectChanges();
  const c = f.componentInstance;
  expect(f.nativeElement.querySelector("#password")).toBeNull();
  c.code.setValue("12345a");
  await c.verify();
  expect(auth.verifyMfa).not.toHaveBeenCalled();
  c.code.setValue("012345");
  await c.verify();
  expect(auth.verifyMfa).toHaveBeenCalledWith("012345");
  await c.cancel();
  expect(auth.cancelMfa).toHaveBeenCalledOnce();
});

it("shows the signed-in user and opens search with the entered query", () => {
  TestBed.inject(UserService).set({
    id: "1",
    name: "Alex",
    mail: "a@b.de",
    mfaActive: false,
  });
  const f = TestBed.createComponent(Home);
  const navigate = vi
    .spyOn(TestBed.inject(Router), "navigate")
    .mockResolvedValue(true);
  f.detectChanges();
  expect(f.nativeElement.textContent).toContain("Alex");
  const input: HTMLInputElement = f.nativeElement.querySelector("input");
  input.value = "Dune";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  f.nativeElement.querySelector(".search-wrapper > button").click();
  expect(navigate).toHaveBeenCalledExactlyOnceWith([
    "/search",
    { search: "Dune" },
  ]);
});

it("links to all signed-in pages and toggles the sidebar", () => {
  status.set("authenticated");
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  const f = TestBed.createComponent(App);
  f.detectChanges();
  const nav: HTMLElement = f.nativeElement.querySelector("app-navigation");
  expect(
    Array.from(nav.querySelectorAll("a.p-button"), (a) =>
      a.getAttribute("href"),
    ),
  ).toEqual([
    "/home",
    "/search",
    "/library",
    "/read",
    "/statistics",
    "/settings",
  ]);
  const toggle = nav.querySelector<HTMLButtonElement>(".minimize-btn")!;
  const logout = nav.querySelector<HTMLButtonElement>(
    '[aria-label="Ausloggen"]',
  )!;
  const hint = f.debugElement
    .query(By.css(".minimize-btn"))
    .injector.get(Tooltip);
  expect(hint.content()).toBe("Navigation minimieren");
  expect(nav.querySelector("[title]")).toBeNull();
  expect(toggle.classList.contains("p-button-sm")).toBe(true);
  expect(logout.classList.contains("p-button-sm")).toBe(true);
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  toggle.click();
  f.detectChanges();
  expect(nav.classList.contains("compact")).toBe(true);
  expect(hint.content()).toBe("Navigation erweitern");
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  toggle.click();
  f.detectChanges();
  expect(nav.classList.contains("compact")).toBe(false);
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  logout.click();
  expect(auth.logout).toHaveBeenCalledOnce();
});
