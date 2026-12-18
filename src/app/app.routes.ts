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
  { path: ROUTES.fallback, redirectTo: ROUTES.home },
];
