import { AuthService } from "../services/auth/auth.service";
import { CanActivateFn, Router } from "@angular/router";
import { APP_CONSTANTS } from "../../app.constants";
import { inject } from "@angular/core";

export const authGuard: CanActivateFn = () =>
  inject(AuthService).isAuthenticated() ||
  inject(Router).createUrlTree(["/", APP_CONSTANTS.ROUTES.login]);
