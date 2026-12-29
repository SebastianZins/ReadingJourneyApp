import { Component, computed, inject, signal, DestroyRef } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { firstValueFrom } from "rxjs";
import { APP_CONSTANTS } from "../../app.constants";
import { AuthService } from "../../core/services/auth/auth.service";
import { HttpService } from "../../core/services/http/http.service";
import { UserService } from "../../core/services/user/user.service";

interface Enrollment {
  secret: string;
  ticket: string;
}

@Component({
  selector: "app-account-security",
  imports: [FormsModule],
  templateUrl: "./accountSecurity.html",
  styleUrl: "./accountSecurity.scss",
})
export class AccountSecurity {
  readonly auth = inject(AuthService);
  private readonly http = inject(HttpService);
  private readonly user = inject(UserService).currentUser;
  private readonly destroy = inject(DestroyRef);
  readonly active = computed(() => !!this.user()?.mfaActive);
  readonly editing = signal(false);
  readonly busy = signal(false);
  readonly error = signal("");
  readonly enrollment = signal<Enrollment | null>(null);
  readonly qr = signal<{ size: number; path: string } | null>(null);
  password = "";
  code = "";
  private timer?: ReturnType<typeof setTimeout>;
  constructor() {
    this.destroy.onDestroy(() => this.cancel());
  }
  cancel() {
    clearTimeout(this.timer);
    this.password = this.code = "";
    this.qr.set(null);
    this.enrollment.set(null);
    this.editing.set(false);
    this.error.set("");
  }
  async begin() {
    if (this.busy()) return;
    this.cancel();
    if (this.active()) {
      this.editing.set(true);
      return;
    }
    this.busy.set(true);
    try {
      const setup = await firstValueFrom(
        this.http.post<Enrollment>(APP_CONSTANTS.API.prepareMfa),
      );
      if (this.destroy.destroyed) return;
      this.enrollment.set(setup);
      this.editing.set(true);
      this.timer = setTimeout(() => {
        this.cancel();
        this.error.set("Die Einrichtung ist abgelaufen. Bitte starte erneut.");
      }, 300000);
      const { QRCodeWriter, BarcodeFormat } = await import("@zxing/library");
      if (this.enrollment() !== setup) return;
      const account = encodeURIComponent(this.user()?.mail || "Konto");
      const uri =
        "otpauth://totp/ReadingJourney:" +
        account +
        "?secret=" +
        setup.secret +
        "&issuer=ReadingJourney&algorithm=SHA1&digits=6&period=30";
      const matrix = new QRCodeWriter().encode(
        uri,
        BarcodeFormat.QR_CODE,
        0,
        0,
        new Map(),
      );
      const size = matrix.getWidth();
      let path = "";
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++)
          if (matrix.get(x, y)) path += "M" + x + " " + y + "h1v1h-1z";
      this.qr.set({ size, path });
    } catch {
      this.error.set(
        this.enrollment()
          ? "QR-Code nicht verfügbar. Verwende den Einrichtungsschlüssel."
          : "Einrichtung fehlgeschlagen. Bitte lade die Seite neu.",
      );
    } finally {
      this.busy.set(false);
    }
  }
  async confirm() {
    if (
      this.busy() ||
      !this.editing() ||
      !this.password ||
      !/^\d{6}$/.test(this.code)
    )
      return;
    this.busy.set(true);
    this.error.set("");
    try {
      await firstValueFrom(
        this.http.post<void>(APP_CONSTANTS.API.configureMfa, {
          enable: !this.active(),
          ticket: this.enrollment()?.ticket ?? null,
          password: this.password,
          code: this.code,
        }),
      );
      this.cancel();
      this.auth.endAfterSecurityChange();
    } catch {
      this.password = this.code = "";
      this.error.set(
        "Änderung fehlgeschlagen. Prüfe dein Passwort und verwende einen neuen Code.",
      );
    } finally {
      this.busy.set(false);
    }
  }
}
