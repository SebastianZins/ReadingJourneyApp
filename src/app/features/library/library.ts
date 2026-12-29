import { ReadingStore } from "../../common/reading/readingStore";

import {
  computed,
  WritableSignal,
  Component,
  ViewChild,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { BookSort, librarySortFields } from "../../core/models/books/bookSort";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import { ActivatedRoute, Router } from "@angular/router";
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

const { lastRead, ...otherFields } = librarySortFields;
const readingSortFields = { lastRead, ...otherFields };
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

  readonly reading = inject(ReadingStore, { optional: true });
  private router = inject(Router);
  open(id: string) {
    this.router.navigate([APP_CONSTANTS.ROUTES.bookDetails, { id }]);
  }
  public readonly route = this.reading
    ? APP_CONSTANTS.ROUTES.read
    : APP_CONSTANTS.ROUTES.library;

  readonly sorting = this.reading
    ? new BookSort(
        {
          ...readingSortFields,
          progress: "Fortschritt",
          duration: "Lesezeit",
          remaining: "Verbleibende Seiten",
          started: "Lesebeginn",
        },
        false,
      )
    : new BookSort(librarySortFields);

  public query: WritableSignal<IBookSearchQuery> = signal({});

  public overviewItems: WritableSignal<undefined | IBookDetails[]> =
    signal(undefined);

  readonly displayed = computed(() => {
    const books = this.overviewItems();
    const store = this.reading;
    if (!books || !store) return books;
    const active = store.active()?.bookId,
      cycles = store.cycles(),
      order = this.sorting.orderBy(),
      direction = this.sorting.orderAscending() ? 1 : -1;
    function key(b: IBookDetails) {
      const cycle = cycles.get(b.id),
        pages = cycle?.readPages ?? b.readPages ?? 0;
      switch (order) {
        case "progress":
          return b.totalPages ? pages / b.totalPages : null;
        case "remaining":
          return b.totalPages ? b.totalPages - pages : null;
        case "duration":
          return (
            cycle?.allTimeDuration ??
            cycle?.totalReadingTime ??
            b.totalReadingTime ??
            0
          );
        case "started":
          return cycle?.started ?? b.started ?? null;
        default:
          return null;
      }
    }
    return books
      .filter(
        (b) =>
          !b.isHidden &&
          (cycles.get(b.id)?.status ?? b.status) === EReadingStatus.Reading,
      )
      .sort((a, b) => {
        if (a.id === active) return -1;
        if (b.id === active) return 1;
        const left = key(a),
          right = key(b);
        return left == null
          ? Number(right != null)
          : right == null
            ? -1
            : (left - right) * direction;
      });
  });
  private readonly _libraryService = inject(LibraryService);
  private readonly _activatedRoute = inject(ActivatedRoute);

  public ngOnInit(): void {
    this.showAllFilterOptions.set(
      this.sorting.restore(this._activatedRoute.snapshot.paramMap),
    );
    const params = new RouteHelper(this._activatedRoute.snapshot.paramMap);
    const search = params.parseStringParamMap("search");
    const queryData: IBookSearchQuery = {
      language:
        params.parseStringParamMap("language") ??
        (this.reading ||
        /^97[89]\d{10}$/.test(search?.replaceAll("-", "") ?? "") ||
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
      status: this.reading
        ? undefined
        : params.parseEnumParamMap(EReadingStatus, "status"),
    };
    if (this.reading || !bookSearchQueryIsEmpty(queryData)) {
      this.bookOverviewList.searchQueryData = { ...queryData };
      this.query.set(queryData);
    }
    this.reading?.changed.subscribe(() => {
      if (this.overviewItems()) this._runSearch();
    });
    this._runSearch();
  }

  private _loadLibraryData(): Observable<IBookDetails[] | undefined> {
    return this._libraryService.getLibraryItems(
      this.sorting.orderBy(),
      this.sorting.orderAscending(),
      this.reading
        ? { ...this.query(), status: EReadingStatus.Reading }
        : this.query(),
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
