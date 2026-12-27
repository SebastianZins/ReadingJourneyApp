import { Component, inject, signal, DestroyRef } from "@angular/core";
import { AuthService } from "../../core/services/auth/auth.service";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { SignOut } from "@primeicons/angular/sign-out";
import { APP_CONSTANTS } from "../../app.constants";
import { ButtonModule } from "primeng/button";

import { TooltipModule } from "primeng/tooltip";

@Component({
  selector: "app-navigation",
  imports: [RouterLink, RouterLinkActive, SignOut, ButtonModule, TooltipModule],
  styleUrl: "./navigation.scss",
  host: { "[class.compact]": "!expanded()" },
  templateUrl: "./navigation.html",
})
export class Navigation {
  private readonly auth = inject(AuthService);
  readonly settings = APP_CONSTANTS.ROUTES.settings;
  readonly items = [
    {
      path: APP_CONSTANTS.ROUTES.home,
      label: "Home",
      icon: "M3 10l9-8 9 8v11h-6v-7H9v7H3z",
    },
    {
      path: APP_CONSTANTS.ROUTES.search,
      label: "Suche",
      icon: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zM15 15l6 6",
    },
    {
      path: APP_CONSTANTS.ROUTES.library,
      label: "Bibliothek",
      icon: "M3 4v16M7 4v16M11 7v13M15 5l4-1 3 15-4 1z",
    },
    {
      path: APP_CONSTANTS.ROUTES.read,
      label: "Lesen",
      icon: "M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
    },
    {
      path: APP_CONSTANTS.ROUTES.statistics,
      label: "Statistik",
      icon: "M3 3v18h18M8 16v-5m5 5V5m5 11V8",
    },
    {
      path: APP_CONSTANTS.ROUTES.settings,
      label: "Einstellungen",
      icon: "M10 2h4l.6 2.6 2 .9 2.4-1.3 2.8 3-1.4 2.3.8 2 2 .5v0L21 13l-.8 2 1.3 2.3-2.8 2.8-2.4-1.4-2 .8L14 22h-4l-.6-2.5-2-.8L5 20l-2.8-2.8L3.5 15l-.8-2L1 12l2-1 .7-2-1.3-2.3L5.2 4l2.2 1.4 2-.8z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
    },
  ];

  private readonly wide = window.matchMedia("(min-width: 64rem)");

  readonly expanded = signal(this.wide.matches);

  constructor() {
    const resize = () => this.expanded.set(this.wide.matches);
    this.wide.addEventListener("change", resize);
    inject(DestroyRef).onDestroy(() =>
      this.wide.removeEventListener("change", resize),
    );
  }

  public logout(): void {
    void this.auth.logout();
  }
}
