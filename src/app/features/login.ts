import { Component, inject, signal } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { ReactiveFormsModule, FormBuilder, Validators } from "@angular/forms";
import { ButtonModule } from "primeng/button";
import { InputTextModule } from "primeng/inputtext";
import { AuthService } from "../core/auth.service";
import { ROUTES, SETTINGS } from "../app.constants";
@Component({
  imports: [ReactiveFormsModule, ButtonModule, InputTextModule, RouterLink],
  template: ` <section>
    <small>READING JOURNEY</small>
    @if (auth.status() === "mfaRequired") {
      <h1>Code bestätigen</h1>
      <p>Gib den sechsstelligen Code aus deiner Authenticator-App ein.</p>
      <form (ngSubmit)="verify()">
        <label for="code">Bestätigungscode</label>
        <input
          pInputText
          id="code"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength="6"
          [formControl]="code"
        />
        <button pButton [disabled]="code.invalid || busy()" [loading]="busy()">
          Bestätigen
        </button>
        <button
          pButton
          type="button"
          [text]="true"
          [disabled]="busy()"
          (click)="cancel()"
        >
          Zurück zur Anmeldung
        </button>
      </form>
    } @else {
      @if (registeredMail) {
        <h1>Jetzt anmelden</h1>
        <p role="status">
          Melde dich mit deinem Passwort an. Falls du schon ein Konto hattest,
          gilt dein bisheriges Passwort.
        </p>
      } @else {
        <h1>Willkommen zurück</h1>
        <p>Melde dich für deine Lesereise an.</p>
      }
      <form [formGroup]="form" (ngSubmit)="login()">
        <label for="email">E-Mail</label>
        <input
          pInputText
          id="email"
          type="email"
          autocomplete="username"
          formControlName="mail"
        />
        <label for="password">Passwort</label>
        <input
          pInputText
          id="password"
          type="password"
          autocomplete="current-password"
          formControlName="password"
        />
        <label class="remember"
          ><input type="checkbox" formControlName="rememberMe" />Angemeldet
          bleiben</label
        >
        <button pButton [disabled]="form.invalid || busy()" [loading]="busy()">
          Anmelden
        </button>
      </form>
      <p class="auth-link">
        Noch kein Konto?
        <a [routerLink]="['/', routes.register]">Registrieren</a>
      </p>
    }
  </section>`,
})
export class Login {
  readonly routes = ROUTES;
  readonly registeredMail =
    (
      inject(Router).currentNavigation()?.extras.info as
        { registeredMail?: string } | undefined
    )?.registeredMail ?? "";
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly busy = signal(false);
  readonly form = this.fb.group({
    mail: [this.registeredMail, [Validators.required, Validators.email]],
    password: ["", Validators.required],
    rememberMe: false,
  });
  readonly code = this.fb.control("", [
    Validators.required,
    Validators.pattern(SETTINGS.mfa),
  ]);
  login() {
    if (this.form.valid)
      return this.submit(() => this.auth.login(this.form.getRawValue()));
    return;
  }
  verify() {
    if (this.code.valid)
      return this.submit(() => this.auth.verifyMfa(this.code.value));
    return;
  }
  cancel() {
    return this.submit(() => this.auth.cancelMfa());
  }
  private async submit(action: () => Promise<void>) {
    if (this.busy()) return;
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
