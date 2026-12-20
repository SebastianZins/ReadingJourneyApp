import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Component, DestroyRef, inject, signal } from "@angular/core";
import { AuthService } from "../../core/services/auth/auth.service";
import { Router, RouterLink } from "@angular/router";
import { InputTextModule } from "primeng/inputtext";
import { APP_CONSTANTS } from "../../app.constants";
import { ButtonModule } from "primeng/button";

@Component({
  imports: [ReactiveFormsModule, RouterLink, ButtonModule, InputTextModule],
  styleUrls: ["./registration.scss"],
  templateUrl: "./registration.html",
})
export class Register {
  readonly routes = APP_CONSTANTS.ROUTES;
  readonly rules = APP_CONSTANTS.SETTINGS.registration;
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
        await this.router.navigateByUrl("/" + APP_CONSTANTS.ROUTES.login, {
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
