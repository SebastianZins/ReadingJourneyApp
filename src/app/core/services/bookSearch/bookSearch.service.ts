import { IBookSearchQuery } from "../../models/books/bookSearch/bookSearchQuery.model";
import { IBookDetails } from "../../models/books/bookSearch/bookDetails.model";
import { APP_CONSTANTS } from "../../../app.constants";
import { BusyIconService } from "../busyIcon.service";
import { inject, Injectable } from "@angular/core";
import { HttpService } from "../http/http.service";
import { HttpParams } from "@angular/common/http";
import { Observable } from "rxjs";

@Injectable({ providedIn: "root" })
export class BookSearchService {
  private readonly _http = inject(HttpService);
  private readonly busyIcon = inject(BusyIconService);

  public searchForBooks(
    query: IBookSearchQuery,
    page: number,
  ): Observable<IBookDetails[]> {
    return this.busyIcon.track(
      this._http.post<IBookDetails[]>(APP_CONSTANTS.API.search, {
        ...query,
        page: page,
      }),
    );
  }

  public getBookDetails(id: string): Observable<IBookDetails | null> {
    const params = new HttpParams().set("id", id);
    return this.busyIcon.track(
      this._http.get<IBookDetails | null>(APP_CONSTANTS.API.details, params),
    );
  }
}
