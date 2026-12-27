import { computed, inject, Injectable, signal } from "@angular/core";
import { finalize, Subscription } from "rxjs";
import { APP_CONSTANTS } from "../../../app.constants";
import { EBookView } from "../../enums/bookView.enum";
import { ETheme } from "../../enums/theme.enum";
import { IUserSettings } from "../../models/user/userSettings.model";
import { HttpService } from "../http/http.service";

const defaults: IUserSettings = {
  bookView: EBookView.Card,
  theme: ETheme.Dark,
};

@Injectable({ providedIn: "root" })
export class UserSettingsService {
  private readonly http = inject(HttpService);
  private readonly current = signal<IUserSettings>({
    ...defaults,
    theme: document.documentElement.classList.contains("app-dark")
      ? ETheme.Dark
      : ETheme.Light,
  });
  private authenticated = false;
  private pending?: Subscription;
  private readonly savingState = signal(false);
  readonly saving = this.savingState.asReadonly();
  readonly bookView = computed(() => this.current().bookView);
  readonly theme = computed(() => this.current().theme);

  load(settings: IUserSettings = defaults) {
    this.pending?.unsubscribe();
    this.authenticated = true;
    this.apply({ ...defaults, ...settings });
  }

  reset() {
    this.pending?.unsubscribe();
    this.authenticated = false;
    this.current.set({ ...defaults, theme: this.theme() });
  }

  setBookView(bookView: EBookView) {
    if (this.authenticated && bookView !== this.bookView())
      this.save({ bookView });
  }

  toggleTheme() {
    this.save({
      theme: this.theme() === ETheme.Dark ? ETheme.Light : ETheme.Dark,
    });
  }

  private apply(settings: IUserSettings) {
    this.current.set(settings);
    const dark = settings.theme === ETheme.Dark;
    document.documentElement.classList.toggle("app-dark", dark);
    try {
      localStorage.setItem(
        APP_CONSTANTS.SETTINGS.theme,
        dark ? "dark" : "light",
      );
    } catch {
      // The current page also works without browser storage.
    }
  }

  private save(changes: Partial<IUserSettings>) {
    if (this.saving()) return;
    const previous = this.current();
    this.apply({ ...previous, ...changes });
    if (!this.authenticated) return;

    this.savingState.set(true);
    this.pending = this.http
      .patch<void>(APP_CONSTANTS.API.userSettings, changes)
      .pipe(finalize(() => this.savingState.set(false)))
      .subscribe({ error: () => this.apply(previous) });
  }
}
