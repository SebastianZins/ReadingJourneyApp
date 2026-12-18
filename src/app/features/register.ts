import { Component, DestroyRef, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { ButtonModule } from "primeng/button";
import { InputTextModule } from "primeng/inputtext";
import { ROUTES, SETTINGS } from "../app.constants";
import { AuthService } from "../core/auth.service";

@Component({
  imports: [ReactiveFormsModule, RouterLink, ButtonModule, InputTextModule],
  styles: [
    `
      .hint {
        color: var(--muted);
        font-size: 0.875rem;
        margin: -0.6rem 0 0.4rem;
      }
      .error {
        color: var(--ink);
        border-left: 3px solid var(--primary);
        padding-left: 0.6rem;
        font-size: 0.875rem;
        margin: 0 0 0.4rem;
      }
    `,
  ],
  template: ` <section>
    <small>READING JOURNEY</small>
    <h1>Konto erstellen</h1>
    <p>Starte deine persönliche Lesereise.</p>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <label for="name">Name</label>
      <input
        pInputText
        id="name"
        autocomplete="name"
        formControlName="name"
        [attr.maxlength]="rules.nameMax"
      />
      @if (fields.name.touched && fields.name.invalid) {
        <p class="error" role="alert">Gib deinen Namen ein.</p>
      }
      <label for="email">E-Mail</label>
      <input
        pInputText
        id="email"
        type="email"
        autocomplete="username"
        formControlName="mail"
      />
      @if (fields.mail.touched && fields.mail.invalid) {
        <p class="error" role="alert">Gib eine gültige E-Mail-Adresse ein.</p>
      }
      <label for="password">Passwort</label>
      <input
        pInputText
        id="password"
        type="password"
        autocomplete="new-password"
        formControlName="password"
        aria-describedby="password-hint"
      />
      <p
        id="password-hint"
        [class]="
          fields.password.touched && fields.password.invalid ? 'error' : 'hint'
        "
      >
        Verwende {{ rules.passwordMin }} bis {{ rules.passwordMax }} Zeichen.
      </p>
      <label for="confirm">Passwort wiederholen</label>
      <input
        pInputText
        id="confirm"
        type="password"
        autocomplete="new-password"
        formControlName="confirm"
      />
      @if (
        fields.confirm.touched &&
        (fields.confirm.invalid || form.hasError("mismatch"))
      ) {
        <p class="error" role="alert">Die Passwörter stimmen nicht überein.</p>
      }
      <button pButton type="submit" [disabled]="busy()" [loading]="busy()">
        Konto erstellen
      </button>
    </form>
    <p class="auth-link">
      Schon registriert? <a [routerLink]="['/', routes.login]">Anmelden</a>
    </p>
  </section>`,
})
export class Register {
  readonly routes = ROUTES;
  readonly rules = SETTINGS.registration;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  readonly busy = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group(
    {
      name: [
        "",
        [
          Validators.required,
          Validators.maxLength(this.rules.nameMax),
          Validators.pattern(this.rules.nonBlank),
        ],
      ],
      mail: ["", [Validators.required, Validators.email]],
      password: [
        "",
        [
          Validators.required,
          Validators.minLength(this.rules.passwordMin),
          Validators.maxLength(this.rules.passwordMax),
          Validators.pattern(this.rules.nonBlank),
        ],
      ],
      confirm: ["", Validators.required],
    },
    {
      validators: (group) =>
        group.value.password === group.value.confirm
          ? null
          : { mismatch: true },
    },
  );
  readonly fields = this.form.controls;

  async submit() {
    if (this.busy()) return;
    this.fields.mail.setValue(this.fields.mail.value.trim());
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { name, mail, password } = this.form.getRawValue();
    this.busy.set(true);
    try {
      await this.auth.register({ name: name.trim(), mail, password });
      if (!this.destroy.destroyed)
        await this.router.navigateByUrl("/" + ROUTES.login, {
          replaceUrl: true,
          info: { registeredMail: mail },
        });
    } catch {
      // The global HTTP interceptor displays the failure.
    } finally {
      this.fields.password.reset();
      this.fields.confirm.reset();
      this.busy.set(false);
    }
  }
}
