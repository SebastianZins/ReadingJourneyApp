import { NfcVisit, validNfcId } from "./core/helper/nfcLink";
import { AuthService } from "./core/services/auth/auth.service";
import { inject } from "@angular/core";
import { RedirectCommand, Router } from "@angular/router";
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
    path: APP_CONSTANTS.ROUTES.nfc + "/:bookId",
    canActivate: [
      async (route) => {
        const auth = inject(AuthService);
        const router = inject(Router);
        const id = route.paramMap.get("bookId");
        if (!validNfcId(id))
          return router.createUrlTree(["/", APP_CONSTANTS.ROUTES.home]);
        await auth.pendingInitialization;
        if (!auth.isAuthenticated()) {
          return new RedirectCommand(
            router.createUrlTree(["/", APP_CONSTANTS.ROUTES.login], {
              queryParams: { nfcBook: id },
            }),
            { replaceUrl: true },
          );
        }
        return new RedirectCommand(
          router.createUrlTree(["/", APP_CONSTANTS.ROUTES.bookDetails, { id }]),
          { replaceUrl: true, info: new NfcVisit(id) },
        );
      },
    ],
    children: [],
  },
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
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/library/library").then((m) => m.LibraryComponent),
  },
  {
    path: APP_CONSTANTS.ROUTES.read,
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/readingOverview/readingOverview").then(
        (m) => m.ReadingOverviewComponent,
      ),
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
      import("./features/search/search").then((m) => m.SearchComponent),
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
