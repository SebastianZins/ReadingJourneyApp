import { computed, inject, Injectable } from "@angular/core";
import { ETheme } from "../enums/theme.enum";
import { UserSettingsService } from "./user/userSettings.service";

@Injectable({ providedIn: "root" })
export class ThemeService {
  private readonly settings = inject(UserSettingsService);
  readonly dark = computed(() => this.settings.theme() === ETheme.Dark);

  toggle() {
    this.settings.toggleTheme();
  }
}
