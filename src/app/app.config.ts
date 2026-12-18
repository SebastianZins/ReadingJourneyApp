import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
} from "@angular/core";
import {
  provideHttpClient,
  withInterceptors,
  withXsrfConfiguration,
} from "@angular/common/http";
import { provideRouter } from "@angular/router";
import { providePrimeNG } from "primeng/config";
import { MessageService } from "primeng/api";
import Aura from "@primeuix/themes/aura";
import { definePreset } from "@primeuix/themes";
import { AuthService } from "./core/auth.service";
import { authInterceptor, errorInterceptor } from "./core/interceptors";
import { routes } from "./app.routes";
import { SETTINGS } from "./app.constants";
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
      license: "",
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
