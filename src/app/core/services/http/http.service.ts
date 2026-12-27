import { HttpClient, HttpParams } from "@angular/common/http";
import { APP_CONSTANTS } from "../../../app.constants";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";

@Injectable({ providedIn: "root" })
export class HttpService {
  private readonly http = inject(HttpClient);
  private readonly timeout = APP_CONSTANTS.SETTINGS.timeout;

  get<T>(url: string, params?: HttpParams): Observable<T> {
    return this.http.get<T>(url, { params, timeout: this.timeout });
  }

  post<T>(
    url: string,
    body: unknown = null,
    params?: HttpParams,
  ): Observable<T> {
    return this.http.post<T>(url, body, { params, timeout: this.timeout });
  }

  patch<T>(url: string, body: unknown, params?: HttpParams): Observable<T> {
    return this.http.patch<T>(url, body, { params, timeout: this.timeout });
  }

  create<T>(url: string, body: unknown, params?: HttpParams): Observable<T> {
    return this.http.put<T>(url, body, { params, timeout: this.timeout });
  }

  delete<T>(url: string, params?: HttpParams, body?: unknown): Observable<T> {
    return this.http.delete<T>(url, { params, body, timeout: this.timeout });
  }
}
