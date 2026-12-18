import { Navigation } from "./navigation";
import { Component, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { ToastModule } from "primeng/toast";
import { ButtonModule } from "primeng/button";
import { ThemeService } from "./core/theme.service";
import { AuthService } from "./core/auth.service";
@Component({
  selector: "app-root",
  imports: [Navigation, RouterOutlet, ToastModule, ButtonModule],
  template: ` <p-toast />
    @if (auth.status() === "authenticated") {
      <app-navigation />
    } @else {
      <header>
        <strong><span>◫</span> ReadingJourney</strong>
        <button
          pButton
          severity="secondary"
          [text]="true"
          (click)="theme.toggle()"
        >
          {{ theme.dark() ? "☀ Hell" : "☾ Dunkel" }}
        </button>
      </header>
    }
    <main>
      @if (auth.status() === "unavailable") {
        <aside role="alert">
          Server nicht erreichbar.
          <button pButton (click)="reload()">Erneut versuchen</button>
        </aside>
      }
      <router-outlet />
    </main>`,
})
export class App {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  reload() {
    location.reload();
  }
}
