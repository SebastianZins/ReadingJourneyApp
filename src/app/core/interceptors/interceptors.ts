import {
	HttpEvent,
	HttpInterceptorFn,
	HttpErrorResponse,
	HttpXsrfTokenExtractor,
} from "@angular/common/http";
import { Observable, takeUntil, catchError, throwError, tap } from "rxjs";
import { NotificationService } from "../services/notification.service";
import { AuthService } from "../services/auth/auth.service";
import { TStream } from "../types/generic/stream.type";
import { APP_CONSTANTS } from "../../app.constants";
import { inject, Injectable } from "@angular/core";
import { TJob } from "../types/generic/job.type";

@Injectable({ providedIn: "root" })
export class RefreshQueue {
	private readonly _auth = inject(AuthService);

	private jobs: TJob[] = [];
	private active = false;
	private generation = 0;
	private session = 0;

	constructor() {
		this._auth.ended.subscribe(() => {
			this.session++;
			this.active = false;
			for (const job of this.jobs.splice(0)) job.fail(Error("Session ended"));
		});
	}

	handle(send: () => TStream): TStream {
		const generation = this.generation,
			session = this.session;
		const enqueue = (refresh: boolean) =>
			new Observable<HttpEvent<unknown>>((subscriber) => {
				const job: TJob = {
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
									if (e.status === 401 && session === this.session) void this._auth.logout();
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
			takeUntil(this._auth.ended),
			catchError((e) =>
				e.status === 401 && session === this.session && this._auth.isAuthenticated() ?
					enqueue(generation === this.generation)
				:	throwError(() => e),
			),
		);
	}

	private async drain(refresh: boolean, session: number) {
		this.active = true;
		try {
			if (refresh) {
				await this._auth.refreshSession();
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
				void this._auth.logout();
			}
		} finally {
			if (session === this.session) this.active = false;
		}
	}
}

export const developmentApiInterceptor: HttpInterceptorFn = (req, next) => {
	if (!req.url.startsWith(APP_CONSTANTS.API_BASE)) return next(req);

	let headers = req.headers;
	const header = APP_CONSTANTS.SETTINGS.header;
	if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !headers.has(header)) {
		// Angular's built-in XSRF interceptor only handles same-origin requests.
		const token = inject(HttpXsrfTokenExtractor).getToken();
		if (token !== null) headers = headers.set(header, token);
	}
	return next(req.clone({ headers, withCredentials: true }));
};

export const authInterceptor: HttpInterceptorFn = (req, next) => {
	if (
		!req.url.startsWith(APP_CONSTANTS.API.base) ||
		APP_CONSTANTS.AUTH_PATHS.has(req.url.split("?")[0])
	)
		return next(req);
	return inject(RefreshQueue).handle(() => next(req));
};

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
	const toast = inject(NotificationService);
	return next(req).pipe(
		tap({
			error: (e: HttpErrorResponse) => {
				if (
					!req.url.startsWith(APP_CONSTANTS.API.base) ||
					[APP_CONSTANTS.API.check, APP_CONSTANTS.API.logout, APP_CONSTANTS.API.refresh].some(
						(path) => path === req.url,
					) ||
					!(e instanceof HttpErrorResponse)
				)
					return;
				if (e.status === 401 && !APP_CONSTANTS.AUTH_PATHS.has(req.url)) return;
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
				toast.error(messages[e.status] ?? "Serverfehler. Bitte versuche es später erneut.");
			},
		}),
	);
};
