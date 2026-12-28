import {
  WritableSignal,
  computed,
  Component,
  ViewChild,
  OnInit,
  signal,
  inject,
} from "@angular/core";
import {
  BookSort,
  searchSortFields,
  sortSearchResults,
} from "../../core/models/books/bookSort";
import { BookOverviewListComponent } from "../../common/bookOverviewList/bookOverviewList";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import { EReadingStatus } from "../../core/enums/readingStatus.enum";
import { LibraryService } from "../../core/services/library/library.service";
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
  public canLoadMore = signal(false);
  private readonly library = inject(LibraryService);
  public query: WritableSignal<IBookSearchQuery> = signal({});

  readonly sorting = new BookSort(searchSortFields);
  private readonly loadedBooks = signal<IBookDetails[] | undefined>(undefined);
  readonly overviewItems = computed(() => {
    const books = this.loadedBooks();
    return books && sortSearchResults(books, this.sorting);
  });

  private readonly _bookSearchService = inject(BookSearchService);
  private readonly _router = inject(Router);
  private readonly _activatedRoute = inject(ActivatedRoute);

  public ngOnInit(): void {
    this.showAllFilterOptions.set(
      this.sorting.restore(this._activatedRoute.snapshot.paramMap),
    );
    const params = new RouteHelper(this._activatedRoute.snapshot.paramMap);
    const search = params.parseStringParamMap("search");
    const isbnSearch = /^97[89]\d{10}$/.test(search?.replaceAll("-", "") ?? "");
    const queryData: IBookSearchQuery = {
      language:
        params.parseStringParamMap("language") ??
        (isbnSearch ||
        params.parseStringParamMap("isbn") ||
        params.parseStringParamMap("issn")
          ? undefined
          : "de"),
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
      this._runSearch();
    }
  }

  private _loadBookData(page: number): Observable<IBookDetails[] | undefined> {
    if (bookSearchQueryIsEmpty(this.query())) {
      return of(undefined);
    }

    if (this.statusOnly()) {
      return this.library.getLibraryItems("createdAt", true, this.query());
    }
    const query = { ...this.query() };
    delete query.status;
    return this._bookSearchService.searchForBooks(query, page);
  }

  private statusOnly(): boolean {
    const query = this.query();
    return (
      query.status != null &&
      bookSearchQueryIsEmpty({ ...query, status: undefined })
    );
  }

  private filterPage(books: IBookDetails[]): IBookDetails[] {
    const status = this.query().status;
    // Keep paging available even when no book on this page matches the status.
    this.canLoadMore.set(books.length > 0 && !this.statusOnly());
    return status == null
      ? books
      : books.filter(
          (book) => (book.status ?? EReadingStatus.Unread) === status,
        );
  }

  public onSearch(query: IBookSearchQuery = this.query()): void {
    this.query.set({ ...query });
    this.bookOverviewList.updateQueryParamMap(this.query());
    this._runSearch();
  }

  private _runSearch(): void {
    if (!this.bookOverviewList.areAdditionalFiltersUnset) {
      this.showAllFilterOptions.set(true);
    }

    this.page.set(0);
    this.canLoadMore.set(false);
    const query = this.query();
    this.dataLoaded.set(false);
    this._loadBookData(0).subscribe({
      next: (result) => {
        if (query !== this.query()) return;
        if (result) {
          this.loadedBooks.set(this.filterPage(result));
          this.dataLoaded.set(true);
        } else {
          this.loadedBooks.set(undefined);
          this.dataLoaded.set(false);
        }
      },
      error: () => {
        if (query !== this.query()) return;
        this.loadedBooks.set(undefined);
        this.dataLoaded.set(false);
      },
    });
  }

  public loadMore(): void {
    if (!this.dataLoaded() || !this.canLoadMore()) return;

    const query = this.query();
    const nextPage = this.page() + 1;
    this._loadBookData(nextPage).subscribe((result) => {
      if (this.query() !== query || this.page() >= nextPage) return;
      const storedResults = this.loadedBooks();
      if (!result || !storedResults) {
        return;
      }

      const items = [...storedResults];
      const ids = new Set(items.map((book) => book.id));
      for (const newBook of this.filterPage(result)) {
        if (!ids.has(newBook.id)) {
          items.push(newBook);
          ids.add(newBook.id);
        }
      }

      this.loadedBooks.set(items);
      this.page.set(nextPage);
    });
  }

  public showDetails(bookId: string): void {
    this._router.navigate([APP_CONSTANTS.ROUTES.bookDetails, { id: bookId }]);
  }
}
