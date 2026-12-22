import { BusyIconService } from "./core/services/busyIcon.service";
import { AuthService } from "./core/services/auth/auth.service";
import { ThemeService } from "./core/services/theme.service";
import { Navigation } from "./common/navigation/navigation";
import { Component, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { ButtonModule } from "primeng/button";
import { ToastModule } from "primeng/toast";

@Component({
  selector: "app-root",
  imports: [Navigation, RouterOutlet, ToastModule, ButtonModule],
  templateUrl: "./app.html",
  styleUrl: "./app.scss",
})
export class App {
  readonly auth = inject(AuthService);
  readonly isBusy = inject(BusyIconService).isBusy;
  readonly theme = inject(ThemeService);
  reload() {
    location.reload();
  }
}
