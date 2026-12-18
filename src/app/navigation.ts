import { Component, inject, signal, DestroyRef } from "@angular/core";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { ROUTES } from "./app.constants";

@Component({
  selector: "app-navigation",
  imports: [RouterLink, RouterLinkActive],
  styleUrl: "./navigation.scss",
  host: { "[class.compact]": "!expanded()" },
  template: ` <nav aria-label="Hauptnavigation">
    <div class="brand" title="ReadingJourney">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M17 3v9l2-2 2 2V3"
        />
      </svg>
      <span>ReadingJourney</span>
    </div>
    @for (item of items; track item.path) {
      <a
        [routerLink]="['/', item.path]"
        routerLinkActive="active"
        ariaCurrentWhenActive="page"
        [class.settings]="item.path === settings"
        [attr.aria-label]="item.label"
        [title]="item.label"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path [attr.d]="item.icon" />
        </svg>
        <span>{{ item.label }}</span></a
      >
    }
    <button
      type="button"
      [attr.aria-expanded]="expanded()"
      [title]="expanded() ? 'Navigation minimieren' : 'Navigation erweitern'"
      [attr.aria-label]="
        expanded() ? 'Navigation minimieren' : 'Navigation erweitern'
      "
      (click)="expanded.set(!expanded())"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 6l-6 6 6 6" /></svg
      ><span>Minimieren</span>
    </button>
  </nav>`,
})
export class Navigation {
  readonly settings = ROUTES.settings;
  readonly items = [
    { path: ROUTES.home, label: "Home", icon: "M3 10l9-8 9 8v11h-6v-7H9v7H3z" },
    {
      path: ROUTES.library,
      label: "Bibliothek",
      icon: "M3 4v16M7 4v16M11 7v13M15 5l4-1 3 15-4 1z",
    },
    {
      path: ROUTES.read,
      label: "Lesen",
      icon: "M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
    },
    {
      path: ROUTES.statistics,
      label: "Statistik",
      icon: "M3 3v18h18M8 16v-5m5 5V5m5 11V8",
    },
    {
      path: ROUTES.settings,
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
}
