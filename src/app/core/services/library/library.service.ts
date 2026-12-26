import { ILibraryQuery } from "../../models/library/libraryItem.model";
import { ILibraryItem } from "../../models/library/libraryQuery.model";
import { EReadingStatus } from "../../enums/readingStatus.enum";
import { IBookData } from "../../models/book/bookData.model";
import { APP_CONSTANTS } from "../../../app.constants";
import { BusyIconService } from "../busyIcon.service";
import { inject, Injectable } from "@angular/core";
import { HttpParams } from "@angular/common/http";
import { HttpService } from "../http.service";
import { Observable } from "rxjs";

@Injectable({ providedIn: "root" })
export class LibraryService {
  private readonly _http = inject(HttpService);
  private readonly busyIcon = inject(BusyIconService);

  public getLibraryItems(
    query: ILibraryQuery = {},
  ): Observable<ILibraryItem[]> {
    return this.busyIcon.track(
      this._http.post<ILibraryItem[]>(
        APP_CONSTANTS.API.library.getLibraryItems,
        query,
      ),
    );
  }

  public getLibraryItem(bookId: string): Observable<ILibraryItem | null> {
    const params = new HttpParams().set("id", bookId);
    return this.busyIcon.track(
      this._http.get<ILibraryItem | null>(
        APP_CONSTANTS.API.library.getLibraryItem,
        params,
      ),
    );
  }

  public addToLibrary(item: IBookData, reading: boolean): Observable<void> {
    const data: ILibraryItem = {
      // Book Data
      bookId: item.id,
      totalPages: item.pageCount ?? 0,
      title: item.title!,
      authors: [],
      categories: [],
      // User Data
      comment: item.comment,
      rating: item.rating,
      status: reading ? EReadingStatus.Reading : EReadingStatus.Unread,
    };

    return this.busyIcon.track(
      this._http.create<void>(APP_CONSTANTS.API.library.addToLibrary, data),
    );
  }

  public removeFromLibrary(bookId: string): Observable<void> {
    const params = new HttpParams().set("id", bookId);
    return this.busyIcon.track(
      this._http.delete<void>(
        APP_CONSTANTS.API.library.removeFromLibrary,
        params,
      ),
    );
  }

  public hideFromLibrary(id: string): Observable<void> {
    const params = new HttpParams({ fromObject: { id } });
    return this.busyIcon.track(
      this._http.patch<void>(
        APP_CONSTANTS.API.library.hideFromLibrary,
        null,
        params,
      ),
    );
  }

  public showInLibrary(id: string): Observable<void> {
    const params = new HttpParams({ fromObject: { id } });
    return this.busyIcon.track(
      this._http.patch<void>(
        APP_CONSTANTS.API.library.showInLibrary,
        null,
        params,
      ),
    );
  }

  public updateComment(id: string, comment: string): Observable<void> {
    const params = new HttpParams({ fromObject: { id, comment } });
    return this.busyIcon.track(
      this._http.patch<void>(
        APP_CONSTANTS.API.library.updateComment,
        null,
        params,
      ),
    );
  }

  public updateRating(id: string, rating: number): Observable<void> {
    const params = new HttpParams({ fromObject: { id, rating } });
    return this.busyIcon.track(
      this._http.patch<void>(
        APP_CONSTANTS.API.library.updateRating,
        null,
        params,
      ),
    );
  }
}
