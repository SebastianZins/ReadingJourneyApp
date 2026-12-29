import { validNfcId } from "../../helper/nfcLink";
import {
  Injectable,
  DestroyRef,
  computed,
  signal,
  inject,
} from "@angular/core";
import { IRegistrationData } from "../../models/auth/registrationData.model";
import { ICredentials } from "../../models/auth/credentials.model";
import { TAuthStatus } from "../../types/auth/authStatus.type";
import { TAuthResult } from "../../types/auth/authResult.type";
import { NotificationService } from "../notification.service";
import { HttpErrorResponse } from "@angular/common/http";
import { APP_CONSTANTS } from "../../../app.constants";
import { BusyIconService } from "../busyIcon.service";
import { defer, Subject, firstValueFrom } from "rxjs";
import { HttpService } from "../http/http.service";
import { UserSettingsService } from "../user/userSettings.service";
import { UserService } from "../user/user.service";
import { Router } from "@angular/router";

@Injectable({ providedIn: "root" })
export class AuthService {
  private readonly state = signal<TAuthStatus>("initializing");
  readonly status = this.state.asReadonly();
  readonly isAuthenticated = computed(() => this.state() === "authenticated");
  readonly ended = new Subject<void>();
  private epoch = 0;
  private readonly channel =
    typeof BroadcastChannel === "function"
      ? new BroadcastChannel(APP_CONSTANTS.SETTINGS.channel)
      : null;

  private readonly _http = inject(HttpService);
  private readonly busyIcon = inject(BusyIconService);
  private initialization?: Promise<void>;
  private _router = inject(Router);
  private readonly settings = inject(UserSettingsService);
  private _userService = inject(UserService);
  private _notificationsService = inject(NotificationService);
  private _destroyRef = inject(DestroyRef);

  constructor() {
    if (this.channel) this.channel.onmessage = () => this.reset();
    this._destroyRef.onDestroy(() => this.channel?.close());
  }

  private post<T>(path: string, body: unknown = {}) {
    return firstValueFrom(this.busyIcon.track(this._http.post<T>(path, body)));
  }

  private exclusive<T>(fn: () => Promise<T>): Promise<T> {
    return navigator.locks
      ? navigator.locks.request(APP_CONSTANTS.SETTINGS.lock, fn)
      : fn();
  }

  private apply(result: TAuthResult) {
    this._userService.set(
      result.status === "authenticated" ? result.user : null,
    );
    if (result.status === "authenticated") {
      this.settings.load(result.settings);
    } else {
      this.settings.reset();
    }
    this.state.set(result.status);
  }

  get pendingInitialization() {
    return this.state() === "initializing" ? this.initialization : undefined;
  }

  initialize() {
    this.initialization = firstValueFrom(
      this.busyIcon.track(defer(() => this.restoreSession())),
    );
    return this.initialization;
  }

  private async restoreSession() {
    const epoch = this.epoch;
    this.state.set("initializing");
    try {
      const result = await this.exclusive(async () => {
        await firstValueFrom(this._http.get<void>(APP_CONSTANTS.API.xsrf));
        return this.post<TAuthResult>(APP_CONSTANTS.API.check);
      });
      if (epoch === this.epoch) this.apply(result);
    } catch (e) {
      if (epoch === this.epoch)
        this.state.set(
          e instanceof HttpErrorResponse && e.status === 401
            ? "unauthenticated"
            : "unavailable",
        );
    }
  }

  register({ name, mail, password }: IRegistrationData) {
    return this.post<void>(APP_CONSTANTS.API.register, {
      name,
      mail,
      password,
    });
  }

  login(data: ICredentials) {
    return this.authenticate(APP_CONSTANTS.API.login, data);
  }

  verifyMfa(code: string) {
    return this.authenticate(APP_CONSTANTS.API.verify, { code });
  }

  private async authenticate(path: string, body: unknown) {
    const epoch = this.epoch;
    const result = await this.exclusive(() =>
      this.post<TAuthResult>(path, body),
    );
    if (epoch !== this.epoch) return;
    this.apply(result);
    if (this.isAuthenticated()) {
      this.channel?.postMessage("session-changed");
      const id = this._router
        .parseUrl(this._router.url)
        .queryParamMap.get("nfcBook");
      const destination = validNfcId(id)
        ? this._router.createUrlTree(["/", APP_CONSTANTS.ROUTES.nfc, id])
        : "/" + APP_CONSTANTS.ROUTES.home;
      await this._router.navigateByUrl(destination, {
        replaceUrl: true,
      });
    }
  }

  async cancelMfa() {
    this.apply({ status: "unauthenticated" });
    await this.post<void>(APP_CONSTANTS.API.cancel);
  }

  async refreshSession() {
    const epoch = this.epoch;
    return this.exclusive(async () => {
      if (epoch !== this.epoch || !this.isAuthenticated())
        throw Error("Session ended");
      await this.post<void>(APP_CONSTANTS.API.refresh);
      if (epoch !== this.epoch) throw Error("Session ended");
    });
  }

  private reset() {
    this.epoch++;
    this.apply({ status: "unauthenticated" });
    this.ended.next();
    void this._router.navigateByUrl("/" + APP_CONSTANTS.ROUTES.login, {
      replaceUrl: true,
    });
  }

  endAfterSecurityChange() {
    this.reset();
    this.channel?.postMessage("logout");
  }

  async logout() {
    this.endAfterSecurityChange();
    try {
      await this.exclusive(() => this.post<void>(APP_CONSTANTS.API.logout));
    } catch {
      this._notificationsService.error(
        "Lokal abgemeldet. Die Serversitzung konnte nicht beendet werden.",
      );
    }
  }
}
