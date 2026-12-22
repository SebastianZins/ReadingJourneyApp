import { AuthService } from "../services/auth/auth.service";
import { CanActivateFn, Router } from "@angular/router";
import { APP_CONSTANTS } from "../../app.constants";
import { inject } from "@angular/core";

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const authorize = () =>
    !auth.isAuthenticated() ||
    router.createUrlTree(["/", APP_CONSTANTS.ROUTES.home]);

  return auth.pendingInitialization?.then(authorize) ?? authorize();
};
