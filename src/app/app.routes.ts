import { Placeholder, Settings } from "./features/pages";
import { Routes } from "@angular/router";
import { ROUTES } from "./app.constants";
import { authGuard, guestGuard } from "./core/guards";
export const routes: Routes = [
  {
    path: ROUTES.register,
    canActivate: [guestGuard],
    loadComponent: () => import("./features/register").then((m) => m.Register),
  },
  {
    path: ROUTES.login,
    canActivate: [guestGuard],
    loadComponent: () => import("./features/login").then((m) => m.Login),
  },
  {
    path: ROUTES.home,
    canActivate: [authGuard],
    loadComponent: () => import("./features/home").then((m) => m.Home),
  },
  ...[
    [ROUTES.library, "Bibliothek", "Hier findest du bald deine Bücher."],
    [ROUTES.read, "Lesen", "Hier kannst du bald deine Lesesitzungen starten."],
    [
      ROUTES.statistics,
      "Statistik",
      "Hier siehst du bald deinen Lesefortschritt.",
    ],
  ].map(([path, title, description]) => ({
    path,
    data: { title, description },
    canActivate: [authGuard],
    component: Placeholder,
  })),
  { path: ROUTES.settings, canActivate: [authGuard], component: Settings },
  { path: ROUTES.fallback, redirectTo: ROUTES.home },
];
