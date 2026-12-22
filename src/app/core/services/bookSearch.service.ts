import { IBookSearchResult } from "../models/book/bookSearchResult.model";
import { IBookSearchQuery } from "../models/book/bookSearchQuery.model";
import { APP_CONSTANTS } from "../../app.constants";
import { inject, Injectable } from "@angular/core";
import { BusyIconService } from "./busyIcon.service";
import { HttpService } from "./http.service";
import { Observable } from "rxjs";

@Injectable({ providedIn: "root" })
export class BookSearchService {
  private readonly _http = inject(HttpService);
  private readonly busyIcon = inject(BusyIconService);

  public searchForBooks(
    query: IBookSearchQuery,
  ): Observable<IBookSearchResult> {
    return this.busyIcon.track(
      this._http.post<IBookSearchResult>(APP_CONSTANTS.API.search, query),
    );
  }
}
