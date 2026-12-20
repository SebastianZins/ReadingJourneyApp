import { ThemeService } from "../../core/services/theme.service";
import { Component, inject } from "@angular/core";
import { ButtonModule } from "primeng/button";

@Component({
  imports: [ButtonModule],
  templateUrl: "./settings.html",
})
export class Settings {
  readonly theme = inject(ThemeService);
}
