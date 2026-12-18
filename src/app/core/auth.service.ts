import {
  DestroyRef,
  inject,
  Injectable,
  signal,
  computed,
} from "@angular/core";
import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { Router } from "@angular/router";
import { firstValueFrom, Subject } from "rxjs";
import { API, ROUTES, SETTINGS } from "../app.constants";
import { User, UserService } from "./user.service";
import { NotificationService } from "./notification.service";

type Status =
  | "initializing"
  | "authenticated"
  | "unauthenticated"
  | "mfaRequired"
  | "unavailable";
type Result =
  | { status: "authenticated"; user: User }
  | { status: "mfaRequired" }
  | { status: "unauthenticated" };
export interface Credentials {
  mail: string;
  password: string;
  rememberMe: boolean;
}
export interface Registration {
  name: string;
  mail: string;
  password: string;
}

@Injectable({ providedIn: "root" })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly users = inject(UserService);
  private readonly notifications = inject(NotificationService);
  private readonly state = signal<Status>("initializing");
  readonly status = this.state.asReadonly();
  readonly isAuthenticated = computed(() => this.state() === "authenticated");
  readonly ended = new Subject<void>();
  private epoch = 0;
  private readonly channel =
    typeof BroadcastChannel === "function"
      ? new BroadcastChannel(SETTINGS.channel)
      : null;
  constructor() {
    if (this.channel) this.channel.onmessage = () => this.reset();
    inject(DestroyRef).onDestroy(() => this.channel?.close());
  }
  private post<T>(path: string, body: unknown = {}) {
    return firstValueFrom(
      this.http.post<T>(path, body, { timeout: SETTINGS.timeout }),
    );
  }
  private exclusive<T>(fn: () => Promise<T>): Promise<T> {
    return navigator.locks ? navigator.locks.request(SETTINGS.lock, fn) : fn();
  }
  private apply(result: Result) {
    this.users.set(result.status === "authenticated" ? result.user : null);
    this.state.set(result.status);
  }
  async initialize() {
    const epoch = this.epoch;
    this.state.set("initializing");
    try {
      const result = await this.exclusive(async () => {
        await firstValueFrom(
          this.http.get<void>(API.xsrf, { timeout: SETTINGS.timeout }),
        );
        return this.post<Result>(API.check);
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
  register({ name, mail, password }: Registration) {
    return this.post<void>(API.register, { name, mail, password });
  }
  login(data: Credentials) {
    return this.authenticate(API.login, data);
  }
  verifyMfa(code: string) {
    return this.authenticate(API.verify, { code });
  }
  private async authenticate(path: string, body: unknown) {
    const epoch = this.epoch;
    const result = await this.exclusive(() => this.post<Result>(path, body));
    if (epoch !== this.epoch) return;
    this.apply(result);
    if (this.isAuthenticated()) {
      this.channel?.postMessage("session-changed");
      await this.router.navigateByUrl("/" + ROUTES.home, { replaceUrl: true });
    }
  }
  async cancelMfa() {
    this.apply({ status: "unauthenticated" });
    await this.post<void>(API.cancel);
  }
  async refreshSession() {
    const epoch = this.epoch;
    return this.exclusive(async () => {
      if (epoch !== this.epoch || !this.isAuthenticated())
        throw Error("Session ended");
      await this.post<void>(API.refresh);
      if (epoch !== this.epoch) throw Error("Session ended");
    });
  }
  private reset() {
    this.epoch++;
    this.apply({ status: "unauthenticated" });
    this.ended.next();
    void this.router.navigateByUrl("/" + ROUTES.login, { replaceUrl: true });
  }
  async logout() {
    this.reset();
    this.channel?.postMessage("logout");
    try {
      await this.exclusive(() => this.post<void>(API.logout));
    } catch {
      this.notifications.error(
        "Lokal abgemeldet. Die Serversitzung konnte nicht beendet werden.",
      );
    }
  }
}
