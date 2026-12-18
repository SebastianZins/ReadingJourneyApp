import { Injectable, signal } from "@angular/core";
import { SETTINGS } from "../app.constants";
@Injectable({ providedIn: "root" })
export class ThemeService {
  readonly dark = signal(
    document.documentElement.classList.contains("app-dark"),
  );
  toggle() {
    this.dark.update((d) => !d);
    document.documentElement.classList.toggle("app-dark", this.dark());
    try {
      localStorage.setItem(SETTINGS.theme, this.dark() ? "dark" : "light");
    } catch {
      /* Storage is optional */
    }
  }
}
