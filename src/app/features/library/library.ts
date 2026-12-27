import {
  WritableSignal,
  Component,
  ViewChild,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import { ActivatedRoute } from "@angular/router";
import { Observable } from "rxjs";
import {
  bookSearchQueryIsEmpty,
  IBookSearchQuery,
} from "../../core/models/books/bookSearch/bookSearchQuery.model";
import { BookOverviewListComponent } from "../../common/bookOverviewList/bookOverviewList";
import { LibraryService } from "../../core/services/library/library.service";
import { EReadingStatus } from "../../core/enums/readingStatus.enum";
import { RouteHelper } from "../../core/helper/route.helper";
import { APP_CONSTANTS } from "../../app.constants";

@Component({
  imports: [BookOverviewListComponent],
  selector: "library",
  styleUrl: "./library.scss",
  templateUrl: "./library.html",
})
export class LibraryComponent implements OnInit {
  @ViewChild("bookOverviewList", { static: true })
  bookOverviewList!: BookOverviewListComponent;
  public showAllFilterOptions = signal(false);

  public readonly route = APP_CONSTANTS.ROUTES.library;

  public orderAscending = signal(true);
  public orderBy = signal("createdAt");

  public query: WritableSignal<IBookSearchQuery> = signal({});

  public overviewItems: WritableSignal<undefined | IBookDetails[]> =
    signal(undefined);

  private readonly _libraryService = inject(LibraryService);
  private readonly _activatedRoute = inject(ActivatedRoute);

  public ngOnInit(): void {
    const params = new RouteHelper(this._activatedRoute.snapshot.paramMap);
    const search = params.parseStringParamMap("search");
    const queryData: IBookSearchQuery = {
      language: params.parseStringParamMap("language") ?? "de",
      search,
      title: params.parseStringParamMap("title"),
      author: params.parseStringParamMap("author"),
      publisher: params.parseStringParamMap("publisher"),
      subject: params.parseStringParamMap("subject"),
      isbn: params.parseStringParamMap("isbn"),
      issn: params.parseStringParamMap("issn"),
      status: params.parseEnumParamMap(EReadingStatus, "status"),
    };
    if (!bookSearchQueryIsEmpty(queryData)) {
      this.bookOverviewList.searchQueryData = { ...queryData };
      this.query.set(queryData);
    }
    this._runSearch();
  }

  private _loadLibraryData(): Observable<IBookDetails[] | undefined> {
    return this._libraryService.getLibraryItems(
      this.orderBy(),
      this.orderAscending(),
      this.query(),
    );
  }

  public onSearch(query: IBookSearchQuery = this.query()): void {
    this.query.set({ ...query });
    this.bookOverviewList.updateQueryParamMap();
    this._runSearch();
  }

  private _runSearch(): void {
    if (!this.bookOverviewList.areAdditionalFiltersUnset) {
      this.showAllFilterOptions.set(true);
    }

    const query = this.query();
    this._loadLibraryData().subscribe({
      next: (result) => {
        if (query !== this.query()) return;
        if (result) {
          this.overviewItems.set(result);
        } else {
          this.overviewItems.set(undefined);
        }
      },
      error: () => {
        if (query !== this.query()) return;
        this.overviewItems.set(undefined);
      },
    });
  }
}
