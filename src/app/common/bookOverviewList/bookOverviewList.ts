import { BookViewSelector } from "../bookViewSelector/bookViewSelector";
import { UserSettingsService } from "../../core/services/user/userSettings.service";
import { EBookView } from "../../core/enums/bookView.enum";
import {
  WritableSignal,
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
  public languages = APP_CONSTANTS.LANGUAGES;

  @Input() public showAllFilterOptions = signal(false);
  @Input() public dataLoaded: boolean = false;
  @Input() public overviewItems: WritableSignal<undefined | IBookDetails[]> =
    signal(undefined);
  @Input() public showLoadMore = false;
  @Input() public parentRoute = "/";

  @Output() public itemClick = new EventEmitter<string>();

  public readonly bookSearchQueryIsEmpty = bookSearchQueryIsEmpty;

  public searchQueryData: IBookSearchQuery = {
    language: "de",
  };

  private _router = inject(Router);

  @Output() public searchBooks = new EventEmitter<IBookSearchQuery>();
  @Output() public loadMore = new EventEmitter<void>();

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
    this.searchQueryData.status = undefined;
    this.updateQueryParamMap();
  }

  public updateQueryParamMap(): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const queryData: any = {
      language: this.searchQueryData.language,
    };
    if (this.searchQueryData.search)
      queryData.search = this.searchQueryData.search;
    if (this.searchQueryData.title)
      queryData.title = this.searchQueryData.title;
    if (this.searchQueryData.author)
      queryData.author = this.searchQueryData.author;
    if (this.searchQueryData.publisher)
      queryData.publisher = this.searchQueryData.publisher;
    if (this.searchQueryData.subject)
      queryData.subject = this.searchQueryData.subject;
    if (this.searchQueryData.isbn) queryData.isbn = this.searchQueryData.isbn;
    if (this.searchQueryData.issn) queryData.issn = this.searchQueryData.issn;
    if (this.searchQueryData.status != null)
      queryData.status = this.searchQueryData.status;

    this._router.navigate([this.parentRoute, queryData]);
  }

  public clearSearch(): void {
    this.searchQueryData.search = undefined;
    this.searchQueryData.language = "de";
    this._clearAdditionalFilters();
  }
}
