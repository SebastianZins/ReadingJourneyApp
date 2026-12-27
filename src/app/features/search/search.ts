import {
  WritableSignal,
  Component,
  ViewChild,
  OnInit,
  signal,
  inject,
} from "@angular/core";
import { BookOverviewListComponent } from "../../common/bookOverviewList/bookOverviewList";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import { RouteHelper } from "../../core/helper/route.helper";
import { ActivatedRoute, Router } from "@angular/router";
import { Observable, of } from "rxjs";
import {
  bookSearchQueryIsEmpty,
  IBookSearchQuery,
} from "../../core/models/books/bookSearch/bookSearchQuery.model";
import { BookSearchService } from "../../core/services/bookSearch/bookSearch.service";
import { APP_CONSTANTS } from "../../app.constants";
import { NgClass } from "@angular/common";

@Component({
  imports: [BookOverviewListComponent, NgClass],
  selector: "search",
  styleUrl: "./search.scss",
  templateUrl: "./search.html",
})
export class SearchComponent implements OnInit {
  @ViewChild("bookOverviewList", { static: true })
  bookOverviewList!: BookOverviewListComponent;
  public showAllFilterOptions = signal(false);
  public dataLoaded = signal(false);
  public readonly route = "/" + APP_CONSTANTS.ROUTES.search;

  public page = signal(0);
  public query: WritableSignal<IBookSearchQuery> = signal({});

  public overviewItems: WritableSignal<undefined | IBookDetails[]> =
    signal(undefined);

  private readonly _bookSearchService = inject(BookSearchService);
  private readonly _router = inject(Router);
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
    };
    if (!bookSearchQueryIsEmpty(queryData)) {
      this.bookOverviewList.searchQueryData = { ...queryData };
      this.query.set(queryData);
      this._runSearch();
    }
  }

  private _loadBookData(page: number): Observable<IBookDetails[] | undefined> {
    if (bookSearchQueryIsEmpty(this.query())) {
      return of(undefined);
    }

    return this._bookSearchService.searchForBooks(this.query(), page);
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

    this.page.set(0);
    const query = this.query();
    this.dataLoaded.set(false);
    this._loadBookData(0).subscribe({
      next: (result) => {
        if (query !== this.query()) return;
        if (result) {
          this.overviewItems.set(result);
          this.dataLoaded.set(true);
        } else {
          this.overviewItems.set(undefined);
          this.dataLoaded.set(false);
        }
      },
      error: () => {
        if (query !== this.query()) return;
        this.overviewItems.set(undefined);
        this.dataLoaded.set(false);
      },
    });
  }

  public loadMore(): void {
    if (!this.dataLoaded() || !this.overviewItems()?.length) return;

    const query = this.query();
    const nextPage = this.page() + 1;
    this._loadBookData(nextPage).subscribe((result) => {
      if (this.query() !== query || this.page() >= nextPage) return;
      const storedResults = this.overviewItems();
      if (!result || !storedResults) {
        return;
      }

      const items = [...storedResults];
      const ids = new Set(items.map((book) => book.id));
      for (const newBook of result) {
        if (!ids.has(newBook.id)) {
          items.push(newBook);
          ids.add(newBook.id);
        }
      }

      this.overviewItems.set(items);
      this.page.set(nextPage);
    });
  }

  public showDetails(bookId: string): void {
    this._router.navigate([APP_CONSTANTS.ROUTES.bookDetails, { id: bookId }]);
  }
}
