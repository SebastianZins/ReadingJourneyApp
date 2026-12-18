import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "./auth.service";
import { ROUTES } from "../app.constants";
export const authGuard: CanActivateFn = () =>
  inject(AuthService).isAuthenticated() ||
  inject(Router).createUrlTree(["/", ROUTES.login]);
export const guestGuard: CanActivateFn = () =>
  !inject(AuthService).isAuthenticated() ||
  inject(Router).createUrlTree(["/", ROUTES.home]);
