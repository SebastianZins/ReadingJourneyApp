import { AuthService } from "./core/services/auth/auth.service";
import { vi, beforeEach, afterEach, it, expect } from "vitest";
import { ThemeService } from "./core/services/theme.service";
import { UserService } from "./core/services/user.service";
import { provideRouter } from "@angular/router";
import { APP_CONSTANTS } from "./app.constants";
import { TestBed } from "@angular/core/testing";
import { Login } from "./features/login/login";
import { MessageService } from "primeng/api";
import { Home } from "./features/home/home";
import { signal } from "@angular/core";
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
      MessageService,
      { provide: AuthService, useValue: auth },
    ],
  });
});

afterEach(() => vi.unstubAllGlobals());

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
  expect(f.nativeElement.textContent).toContain("Erneut versuchen");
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

it("shows the signed-in user and dispatches logout", () => {
  TestBed.inject(UserService).set({
    id: "1",
    name: "Alex",
    mail: "a@b.de",
    mfaActive: false,
  });
  const f = TestBed.createComponent(Home);
  f.detectChanges();
  expect(f.nativeElement.textContent).toContain("Alex");
  f.nativeElement.querySelector("button").click();
  expect(auth.logout).toHaveBeenCalledOnce();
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
  expect(Array.from(nav.querySelectorAll("a"), (a) => a.pathname)).toEqual([
    "/home",
    "/library",
    "/read",
    "/statistics",
    "/settings",
  ]);
  const toggle = nav.querySelector("button")!;
  toggle.click();
  f.detectChanges();
  expect(nav.classList.contains("compact")).toBe(true);
  toggle.click();
  f.detectChanges();
  expect(nav.classList.contains("compact")).toBe(false);
});
