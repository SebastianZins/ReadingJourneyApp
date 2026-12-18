import { provideHttpClient, withInterceptors, withXsrfConfiguration } from "@angular/common/http";
import { ApplicationConfig, inject, provideAppInitializer } from "@angular/core";
import { authInterceptor, errorInterceptor } from "./core/interceptors";
import { AuthService } from "./core/auth.service";
import { provideRouter } from "@angular/router";
import { providePrimeNG } from "primeng/config";
import { definePreset } from "@primeuix/themes";
import { MessageService } from "primeng/api";
import { SETTINGS } from "./app.constants";
import Aura from "@primeuix/themes/aura";
import { routes } from "./app.routes";
const palette = {
	primary: {
		color: "var(--primary)",
		contrastColor: "var(--contrast)",
		hoverColor: "var(--hover)",
		activeColor: "var(--hover)",
	},
};
const preset = definePreset(Aura, {
	semantic: { colorScheme: { light: palette, dark: palette } },
});
export const config: ApplicationConfig = {
	providers: [
		provideRouter(routes),
		MessageService,
		providePrimeNG({
			license:
				"eyJpZCI6IjI1NjUwMDYyLTc3MGQtNGU4ZS1iYTAyLTc2NTVmOGVkMDhhZiIsInByb2R1Y3QiOiJwcmltZXVpIiwidGllciI6ImNvbW11bml0eSIsInR5cGUiOiJkZXYiLCJpYXQiOjE3OTIyMzM3MzcsImV4cCI6MTgyMzc2OTczN30.CJ-lthSG-ymQzhkKwLw4OuHH2sREUog0ruUScanM5L4eyOAwxXM6Zfw7s3lF1jk0ro-xl-CAMXnMzK3m1NmWDw",
			theme: { preset, options: { darkModeSelector: ".app-dark" } },
		}),
		provideHttpClient(
			withXsrfConfiguration({
				cookieName: SETTINGS.xsrf,
				headerName: SETTINGS.header,
			}),
			withInterceptors([errorInterceptor, authInterceptor]),
		),
		provideAppInitializer(() => inject(AuthService).initialize()),
	],
};
