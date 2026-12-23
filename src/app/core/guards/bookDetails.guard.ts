import { CanActivateFn, Router } from "@angular/router";
import { APP_CONSTANTS } from "../../app.constants";
import { inject } from "@angular/core";

export const bookDetailsGuard: CanActivateFn = (route) =>
  Boolean(route.paramMap.get("id")) ||
  inject(Router).createUrlTree(["/", APP_CONSTANTS.ROUTES.home]);
