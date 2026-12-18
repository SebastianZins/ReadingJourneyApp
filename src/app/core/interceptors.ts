import { inject, Injectable } from "@angular/core";
import {
  HttpEvent,
  HttpInterceptorFn,
  HttpErrorResponse,
} from "@angular/common/http";
import { Observable, catchError, throwError, tap, takeUntil } from "rxjs";
import { AuthService } from "./auth.service";
import { NotificationService } from "./notification.service";
import { API, AUTH_PATHS } from "../app.constants";

type Stream = Observable<HttpEvent<unknown>>;
type Job = { run: () => Promise<void>; fail: (reason: unknown) => void };

@Injectable({ providedIn: "root" })
export class RefreshQueue {
  private readonly auth = inject(AuthService);
  private jobs: Job[] = [];
  private active = false;
  private generation = 0;
  private session = 0;
  constructor() {
    this.auth.ended.subscribe(() => {
      this.session++;
      this.active = false;
      for (const job of this.jobs.splice(0)) job.fail(Error("Session ended"));
    });
  }
  handle(send: () => Stream): Stream {
    const generation = this.generation,
      session = this.session;
    const enqueue = (refresh: boolean) =>
      new Observable<HttpEvent<unknown>>((subscriber) => {
        const job: Job = {
          fail: (e) => subscriber.error(e),
          run: () =>
            new Promise<void>((resolve) => {
              if (subscriber.closed) {
                resolve();
                return;
              }
              subscriber.add(resolve);
              const sub = send().subscribe({
                next: (event) => subscriber.next(event),
                error: (e) => {
                  subscriber.error(e);
                  if (e.status === 401 && session === this.session)
                    void this.auth.logout();
                },
                complete: () => subscriber.complete(),
              });
              subscriber.add(sub);
            }),
        };
        this.jobs.push(job);
        if (!this.active) void this.drain(refresh, session);
        return () => {
          const i = this.jobs.indexOf(job);
          if (i >= 0) this.jobs.splice(i, 1);
        };
      });
    if (this.active) return enqueue(false);
    return send().pipe(
      takeUntil(this.auth.ended),
      catchError((e) =>
        e.status === 401 &&
        session === this.session &&
        this.auth.isAuthenticated()
          ? enqueue(generation === this.generation)
          : throwError(() => e),
      ),
    );
  }
  private async drain(refresh: boolean, session: number) {
    this.active = true;
    try {
      if (refresh) {
        await this.auth.refreshSession();
        this.generation++;
      }
      while (session === this.session && this.jobs.length) {
        const job = this.jobs[0];
        await job.run();
        if (this.jobs[0] === job) this.jobs.shift();
      }
    } catch (e) {
      if (session === this.session) {
        for (const job of this.jobs.splice(0)) job.fail(e);
        void this.auth.logout();
      }
    } finally {
      if (session === this.session) this.active = false;
    }
  }
}
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API.base) || AUTH_PATHS.has(req.url.split("?")[0]))
    return next(req);
  return inject(RefreshQueue).handle(() => next(req));
};
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(NotificationService);
  return next(req).pipe(
    tap({
      error: (e: HttpErrorResponse) => {
        if (
          !req.url.startsWith(API.base) ||
          [API.check, API.logout, API.refresh].some(
            (path) => path === req.url,
          ) ||
          !(e instanceof HttpErrorResponse)
        )
          return;
        if (e.status === 401 && !AUTH_PATHS.has(req.url)) return;
        const messages: Record<number, string> = {
          0: "Keine Verbindung zum Server.",
          400: "Bitte prüfe deine Eingaben.",
          401: "Die Anmeldedaten oder der Code sind ungültig.",
          403: "Zugriff verweigert.",
          404: "Nicht gefunden.",
          409: "Die Daten wurden inzwischen geändert.",
          422: "Ungültige Eingabe.",
          429: "Zu viele Versuche. Bitte warte einen Moment.",
        };
        toast.error(
          messages[e.status] ??
            "Serverfehler. Bitte versuche es später erneut.",
        );
      },
    }),
  );
};
