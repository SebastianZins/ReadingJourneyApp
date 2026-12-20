import {
  withXsrfConfiguration,
  provideHttpClient,
  withInterceptors,
} from "@angular/common/http";
import {
  errorInterceptor,
  authInterceptor,
  developmentApiInterceptor,
} from "./core/interceptors/interceptors";
import { environment } from "../environments/environment";
import {
  provideAppInitializer,
  ApplicationConfig,
  inject,
} from "@angular/core";
import { AuthService } from "./core/services/auth/auth.service";
import { provideRouter } from "@angular/router";
import { providePrimeNG } from "primeng/config";
import { definePreset } from "@primeuix/themes";
import { APP_CONSTANTS } from "./app.constants";
import { MessageService } from "primeng/api";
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
        cookieName: APP_CONSTANTS.SETTINGS.xsrf,
        headerName: APP_CONSTANTS.SETTINGS.header,
      }),
      withInterceptors([
        ...(environment.apiOrigin ? [developmentApiInterceptor] : []),
        errorInterceptor,
        authInterceptor,
      ]),
    ),
    provideAppInitializer(() => inject(AuthService).initialize()),
  ],
};
