import { ReactiveFormsModule, FormBuilder, Validators } from "@angular/forms";
import { AuthService } from "../../core/services/auth/auth.service";
import { Component, inject, signal } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { InputTextModule } from "primeng/inputtext";
import { APP_CONSTANTS } from "../../app.constants";
import { ButtonModule } from "primeng/button";

@Component({
  imports: [ReactiveFormsModule, ButtonModule, InputTextModule, RouterLink],
  templateUrl: "./login.html",
  styleUrl: "./login.scss",
})
export class Login {
  readonly routes = APP_CONSTANTS.ROUTES;

  private readonly _router = inject(Router);
  readonly registeredMail =
    (
      this._router.currentNavigation()?.extras.info as
        { registeredMail?: string } | undefined
    )?.registeredMail ?? "";

  readonly auth = inject(AuthService);
  private readonly _fb = inject(FormBuilder).nonNullable;

  readonly busy = signal(false);
  readonly form = this._fb.group({
    mail: [this.registeredMail, [Validators.required, Validators.email]],
    password: ["", Validators.required],
    rememberMe: false,
  });
  readonly code = this._fb.control("", [
    Validators.required,
    Validators.pattern(APP_CONSTANTS.SETTINGS.mfa),
  ]);
  readonly mfaForm = this._fb.group({ code: this.code });

  login() {
    if (this.form.valid) {
      return this.submit(() => this.auth.login(this.form.getRawValue()));
    }
    return;
  }

  verify() {
    if (this.code.valid) {
      return this.submit(() => this.auth.verifyMfa(this.code.value));
    }
    return;
  }

  cancel() {
    return this.submit(() => this.auth.cancelMfa());
  }
  private async submit(action: () => Promise<void>) {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    try {
      await action();
    } catch {
      /* API errors are displayed by errorInterceptor. */
    } finally {
      this.form.controls.password.reset();
      this.code.reset();
      this.busy.set(false);
    }
  }
}
