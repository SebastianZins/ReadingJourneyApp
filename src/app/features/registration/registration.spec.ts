import { AuthService } from "../../core/services/auth/auth.service";
import { TAuthStatus } from "../../core/types/auth/authStatus.type";
import { RouterTestingHarness } from "@angular/router/testing";
import { provideRouter, Router } from "@angular/router";
import { beforeEach, it, expect, vi } from "vitest";
import { TestBed } from "@angular/core/testing";
import { routes } from "../../app.routes";
import { Register } from "./registration";
import { signal } from "@angular/core";
import { Login } from "../login/login";
import { Home } from "../home/home";

const auth = {
	status: signal<TAuthStatus>("unauthenticated"),
	isAuthenticated: () => auth.status() === "authenticated",
	register: vi.fn(),
};
const password = "ein langes Passwort";
const input = {
	name: " Alex ",
	mail: "test@example.org",
	password,
	confirm: password,
};
beforeEach(() => {
	auth.status.set("unauthenticated");
	auth.register.mockReset();
	TestBed.configureTestingModule({
		providers: [provideRouter(routes), { provide: AuthService, useValue: auth }],
	});
});
it("links from login and returns with the email only", async () => {
	const harness = await RouterTestingHarness.create("/login");
	expect(harness.routeNativeElement?.querySelector("a")?.getAttribute("href")).toBe("/register");
	const c = await harness.navigateByUrl("/register", Register);
	c.form.setValue(input);
	await Promise.all([c.submit(), c.submit()]);
	expect(auth.register).toHaveBeenCalledExactlyOnceWith({
		name: "Alex",
		mail: input.mail,
		password,
	});
	expect(TestBed.inject(Router).url).toBe("/login");
	const login = harness.routeDebugElement?.componentInstance as Login;
	expect(login.form.controls.mail.value).toBe(input.mail);
	expect(login.form.controls.password.value).toBe("");
});
it("redirects signed-in users from registration to home", async () => {
	auth.status.set("authenticated");

	const harness = await RouterTestingHarness.create("/register");
	expect(TestBed.inject(Router).url).toBe("/home");
	expect(harness.routeDebugElement?.componentInstance).toBeInstanceOf(Home);
});
it("rejects empty names, invalid mail, short and mismatched passwords", async () => {
	const c = TestBed.createComponent(Register).componentInstance;
	for (const invalid of [
		{ name: " " },
		{ mail: "invalid" },
		{ password: "short", confirm: "short" },
		{ confirm: "different" },
	]) {
		c.form.setValue({ ...input, ...invalid });
		await c.submit();
	}
	expect(auth.register).not.toHaveBeenCalled();
});
it("keeps the form available after an API error and clears secrets", async () => {
	const c = TestBed.createComponent(Register).componentInstance;
	auth.register.mockRejectedValueOnce(new Error("offline"));
	c.form.setValue(input);
	await c.submit();
	expect(c.busy()).toBe(false);
	expect(c.fields.mail.value).toBe(input.mail);
	expect(c.fields.password.value).toBe("");
	expect(c.fields.confirm.value).toBe("");
});
