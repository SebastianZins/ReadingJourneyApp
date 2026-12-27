import { IReadingSessionQuery } from "../../models/books/library/readingSession.Query.model";
import { IReadingSession } from "../../models/books/library/readingSession.model";
import { APP_CONSTANTS } from "../../../app.constants";
import { BusyIconService } from "../busyIcon.service";
import { inject, Injectable } from "@angular/core";
import { HttpService } from "../http/http.service";
import { HttpParams } from "@angular/common/http";
import { Observable } from "rxjs";

@Injectable({ providedIn: "root" })
export class ReadingSessionService {
  private readonly _http = inject(HttpService);
  private readonly busyIcon = inject(BusyIconService);

  public getSessions(
    query: IReadingSessionQuery = {},
  ): Observable<IReadingSession[]> {
    return this.busyIcon.track(
      this._http.post<IReadingSession[]>(
        APP_CONSTANTS.API.readingSession,
        query,
      ),
    );
  }

  public getSession(sessionId: string): Observable<IReadingSession | null> {
    const params = new HttpParams({ fromObject: { sessionId } });
    return this.busyIcon.track(
      this._http.get<IReadingSession | null>(
        APP_CONSTANTS.API.readingSession,
        params,
      ),
    );
  }

  public deleteSession(sessionId: string): Observable<void> {
    const params = new HttpParams({ fromObject: { sessionId } });
    return this.busyIcon.track(
      this._http.delete<void>(APP_CONSTANTS.API.readingSession, params),
    );
  }

  public updateSession(session: IReadingSession): Observable<void> {
    return this.busyIcon.track(
      this._http.patch<void>(APP_CONSTANTS.API.readingSession, session),
    );
  }
}
