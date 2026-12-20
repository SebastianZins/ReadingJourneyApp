import { APP_CONSTANTS } from "../../app.constants";
import { Injectable, signal } from "@angular/core";

@Injectable({ providedIn: "root" })
export class ThemeService {
	readonly dark = signal(document.documentElement.classList.contains("app-dark"));

	toggle() {
		this.dark.update((d) => !d);
		document.documentElement.classList.toggle("app-dark", this.dark());
		try {
			localStorage.setItem(APP_CONSTANTS.SETTINGS.theme, this.dark() ? "dark" : "light");
		} catch {
			/* Storage is optional */
		}
	}
}
