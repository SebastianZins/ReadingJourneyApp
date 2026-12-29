import { AccountSecurity } from "./accountSecurity";
import { BookViewSelector } from "../../common/bookViewSelector/bookViewSelector";
import { UserSettingsService } from "../../core/services/user/userSettings.service";
import { ThemeService } from "../../core/services/theme.service";
import { Component, inject } from "@angular/core";

@Component({
  imports: [BookViewSelector, AccountSecurity],
  styleUrl: "./settings.scss",
  templateUrl: "./settings.html",
})
export class Settings {
  readonly settings = inject(UserSettingsService);
  readonly theme = inject(ThemeService);
}
