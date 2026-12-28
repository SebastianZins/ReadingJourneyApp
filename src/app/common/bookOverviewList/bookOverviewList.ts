import {
  BarcodeScanner,
  googleScanQuery,
  PublicationCode,
} from "../barcodeScanner/barcodeScanner";
import { BookSort } from "../../core/models/books/bookSort";
import { BookViewSelector } from "../bookViewSelector/bookViewSelector";
import { UserSettingsService } from "../../core/services/user/userSettings.service";
import { readingStatusLabels } from "../../core/enums/readingStatus.enum";
import { EBookView } from "../../core/enums/bookView.enum";
import {
  Signal,
  EventEmitter,
  Component,
  inject,
  signal,
  Output,
  Input,
} from "@angular/core";
import {
  bookSearchQueryIsEmpty,
  IBookSearchQuery,
} from "../../core/models/books/bookSearch/bookSearchQuery.model";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import { BookPreviewComponent } from "../bookOverviewItem/bookOverviewItem";
import { Search as SearchIcon } from "@primeicons/angular/search";
import { Times as TimesIcon } from "@primeicons/angular/times";
import { InputTextModule } from "primeng/inputtext";
import { InputIconModule } from "primeng/inputicon";
import { IconFieldModule } from "primeng/iconfield";
import { APP_CONSTANTS } from "../../app.constants";
import { CheckboxModule } from "primeng/checkbox";
import { ButtonModule } from "primeng/button";
import { SelectModule } from "primeng/select";
import { FormsModule } from "@angular/forms";
import { LabelModule } from "primeng/label";
import { Router } from "@angular/router";

@Component({
  imports: [
    BarcodeScanner,
    ButtonModule,
    InputTextModule,
    SearchIcon,
    InputIconModule,
    FormsModule,
    SelectModule,
    CheckboxModule,
    LabelModule,
    TimesIcon,
    IconFieldModule,
    BookPreviewComponent,
    BookViewSelector,
  ],
  selector: "book-overview-list",
  styleUrl: "./bookOverviewList.scss",
  templateUrl: "./bookOverviewList.html",
})
export class BookOverviewListComponent {
  protected readonly views = EBookView;
  protected readonly view = signal(inject(UserSettingsService).bookView());
  protected readonly statusOptions = Object.entries(readingStatusLabels).map(
    ([value, label]) => ({ value: Number(value), label }),
  );
  public languages = APP_CONSTANTS.LANGUAGES;

  @Input() public showAllFilterOptions = signal(false);
  @Input() public dataLoaded: boolean = false;
  @Input() public sorting?: BookSort;
  @Output() public sortChanged = new EventEmitter<void>();
  protected readonly directions = [
    { label: "Aufsteigend", value: true },
    { label: "Absteigend", value: false },
  ];

  @Input() public overviewItems: Signal<undefined | IBookDetails[]> =
    signal(undefined);
  @Input() public showLoadMore = false;
  @Input() reading = false;
  @Input() googleSearch = false;
  @Input() public parentRoute = "/";

  @Output() public itemClick = new EventEmitter<string>();

  public readonly bookSearchQueryIsEmpty = bookSearchQueryIsEmpty;

  public searchQueryData: IBookSearchQuery = {
    language: "de",
  };

  private _router = inject(Router);

  @Output() public searchBooks = new EventEmitter<IBookSearchQuery>();
  @Output() public loadMore = new EventEmitter<void>();

  async onScan(code: PublicationCode) {
    this.searchQueryData = this.googleSearch
      ? await googleScanQuery(code)
      : { ...code };
    this.showAllFilterOptions.set(!this.searchQueryData.search);
    this.onSearch();
  }
  public onSearch(): void {
    this.searchBooks.emit(this.searchQueryData);
  }

  public changeShowAllFilterOptions(): void {
    this.showAllFilterOptions.update((val) => {
      val = !val;
      if (!val) {
        this._clearAdditionalFilters();
      }
      return val;
    });
  }

  private readonly _undefinedOrEmptyString = (value?: string): boolean =>
    !value || value.length === 0;

  public get areFiltersUnset(): boolean {
    return (
      this._undefinedOrEmptyString(this.searchQueryData.search) &&
      this.areAdditionalFiltersUnset
    );
  }

  public get areAdditionalFiltersUnset(): boolean {
    return (
      this._undefinedOrEmptyString(this.searchQueryData.title) &&
      this._undefinedOrEmptyString(this.searchQueryData.author) &&
      this._undefinedOrEmptyString(this.searchQueryData.publisher) &&
      this._undefinedOrEmptyString(this.searchQueryData.subject) &&
      this._undefinedOrEmptyString(this.searchQueryData.isbn) &&
      this._undefinedOrEmptyString(this.searchQueryData.issn) &&
      (!this.reading || !this.searchQueryData.language) &&
      this.searchQueryData.status == null
    );
  }

  private _clearAdditionalFilters(): void {
    this.searchQueryData.title = undefined;
    this.searchQueryData.author = undefined;
    this.searchQueryData.publisher = undefined;
    this.searchQueryData.subject = undefined;
    this.searchQueryData.isbn = undefined;
    this.searchQueryData.issn = undefined;
    const hadStatus = this.searchQueryData.status != null;
    this.searchQueryData.status = undefined;
    if (hadStatus || this.reading) this.onSearch();
    else this.updateQueryParamMap();
  }

  public updateQueryParamMap(
    query: IBookSearchQuery = this.searchQueryData,
  ): void {
    const queryData: Record<string, string | boolean | number> = {};
    for (const [field, value] of Object.entries(query)) {
      if (value != null && value !== "") queryData[field] = value;
    }
    Object.assign(queryData, this.sorting?.routeParams());

    this._router.navigate([this.parentRoute, queryData]);
  }

  public clearSearch(): void {
    this.searchQueryData.search = undefined;
    this.searchQueryData.language = this.reading ? undefined : "de";
    this._clearAdditionalFilters();
  }
}
