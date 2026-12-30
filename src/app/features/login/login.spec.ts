import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";
import { Login } from "./login";
import { AuthService } from "../../core/services/auth/auth.service";
import { provideRouter } from "@angular/router";
function setup(status = "unauthenticated") {
  const auth = {
    login: vi.fn(),
    verifyMfa: vi.fn(),
    cancelMfa: vi.fn(),
    status: () => status,
  };
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
  });
  const fixture = TestBed.createComponent(Login);
  fixture.detectChanges();
  return { login: fixture.componentInstance, auth, fixture };
}
it("submits the MFA form once without navigating away", async () => {
  const { fixture, auth } = setup("mfaRequired");
  const form: HTMLFormElement = fixture.nativeElement.querySelector("form");
  const input = form.querySelector("input")!;
  const confirm = form.querySelector("button")!;
  expect(confirm.disabled).toBe(true);
  input.value = "012345";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  fixture.detectChanges();
  let prevented = false;
  form.addEventListener("submit", (event) => {
    prevented = event.defaultPrevented;
    event.preventDefault();
  });
  confirm.click();
  await fixture.whenStable();
  expect(prevented).toBe(true);
  expect(auth.verifyMfa).toHaveBeenCalledExactlyOnceWith("012345");
});
it("blocks duplicate submissions and clears only sensitive fields after a failure", async () => {
  const { login, auth } = setup();
  let reject!: (reason: Error) => void;
  const pending = new Promise<void>((_, fail) => {
    reject = fail;
  });
  auth.login.mockReturnValue(pending);
  const credentials = {
    mail: "a@example.org",
    password: "example",
    rememberMe: true,
  };
  login.form.setValue(credentials);
  const submission = login.login();
  expect(login.busy()).toBe(true);
  await login.login();
  expect(auth.login).toHaveBeenCalledExactlyOnceWith(credentials);
  reject(new Error("denied"));
  await submission;
  expect(login.busy()).toBe(false);
  expect(login.form.getRawValue()).toEqual({ ...credentials, password: "" });
});
it("clears the MFA code after verification failure and cancellation", async () => {
  const { login, auth } = setup();
  auth.verifyMfa.mockRejectedValue(new Error("invalid"));
  login.code.setValue("012345");
  await login.verify();
  expect(auth.verifyMfa).toHaveBeenCalledWith("012345");
  expect(login.code.value).toBe("");
  login.code.setValue("123");
  await login.cancel();
  expect(auth.cancelMfa).toHaveBeenCalledOnce();
  expect(login.code.value).toBe("");
});
