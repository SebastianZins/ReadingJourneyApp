import { IBookSearchResult } from "../models/book/bookSearchResult.model";
import { IBookSearchQuery } from "../models/book/bookSearchQuery.model";
import { IBookData } from "../models/book/bookData.model";
import { BusyIconService } from "./busyIcon.service";
import { APP_CONSTANTS } from "../../app.constants";
import { inject, Injectable } from "@angular/core";
import { HttpParams } from "@angular/common/http";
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

  public getBookDetails(id: string): Observable<IBookData | null> {
    const params = new HttpParams().set("id", id);
    return this.busyIcon.track(
      this._http.get<IBookData | null>(APP_CONSTANTS.API.details, params),
    );
  }
}
