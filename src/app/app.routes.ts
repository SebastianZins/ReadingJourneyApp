import { bookDetailsResolver } from "./core/resolvers/bookDetailsResolver";
import { bookDetailsGuard } from "./core/guards/bookDetails.guard";
import { Placeholder } from "./features/placeholder/placeholder";
import { Settings } from "./features/settings/settings";
import { guestGuard } from "./core/guards/guest.guard";
import { authGuard } from "./core/guards/auth.guard";
import { APP_CONSTANTS } from "./app.constants";
import { Routes } from "@angular/router";

export const routes: Routes = [
  {
    path: APP_CONSTANTS.ROUTES.register,
    canActivate: [guestGuard],
    loadComponent: () =>
      import("./features/registration/registration").then((m) => m.Register),
  },
  {
    path: APP_CONSTANTS.ROUTES.login,
    canActivate: [guestGuard],
    loadComponent: () => import("./features/login/login").then((m) => m.Login),
  },
  {
    path: APP_CONSTANTS.ROUTES.home,
    canActivate: [authGuard],
    loadComponent: () => import("./features/home/home").then((m) => m.Home),
  },
  {
    path: APP_CONSTANTS.ROUTES.library,
    data: {
      title: "Bibliothek",
      description: "Hier findest du bald deine Bücher.",
    },
    canActivate: [authGuard],
    component: Placeholder,
  },
  {
    path: APP_CONSTANTS.ROUTES.read,
    data: {
      title: "Lesen",
      description: "Hier kannst du bald deine Lesesitzungen starten.",
    },
    canActivate: [authGuard],
    component: Placeholder,
  },
  {
    path: APP_CONSTANTS.ROUTES.statistics,
    data: {
      title: "Statistik",
      description: "Hier siehst du bald deinen Lesefortschritt.",
    },
    canActivate: [authGuard],
    component: Placeholder,
  },
  {
    path: APP_CONSTANTS.ROUTES.search,
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/search/search").then((m) => m.Search),
  },
  {
    path: APP_CONSTANTS.ROUTES.bookDetails,
    canActivate: [authGuard, bookDetailsGuard],
    loadComponent: () =>
      import("./features/bookDetails/bookDetails").then((m) => m.BookDetails),
    resolve: {
      bookData: bookDetailsResolver,
    },
  },
  {
    path: APP_CONSTANTS.ROUTES.settings,
    canActivate: [authGuard],
    component: Settings,
  },
  {
    path: APP_CONSTANTS.ROUTES.fallback,
    redirectTo: APP_CONSTANTS.ROUTES.home,
  },
];
