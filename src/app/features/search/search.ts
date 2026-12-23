import { BookSearchPreview } from "./components/bookSearchPreview/bookSearchPreview";
import { IBookSearchResult } from "../../core/models/book/bookSearchResult.model";
import {
  WritableSignal,
  Component,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { IBookSearchQuery } from "../../core/models/book/bookSearchQuery.model";
import { BookSearchService } from "../../core/services/bookSearch.service";
import { Search as SearchIcon } from "@primeicons/angular/search";
import { Times as TimesIcon } from "@primeicons/angular/times";
import { InputTextModule } from "primeng/inputtext";
import { InputIconModule } from "primeng/inputicon";
import { IconFieldModule } from "primeng/iconfield";
import { CheckboxModule } from "primeng/checkbox";
import { ActivatedRoute } from "@angular/router";
import { ButtonModule } from "primeng/button";
import { SelectModule } from "primeng/select";
import { FormsModule } from "@angular/forms";
import { LabelModule } from "primeng/label";
import { NgClass } from "@angular/common";
import { Observable, of } from "rxjs";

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
    BookSearchPreview,
    NgClass,
  ],
  selector: "app-search",
  styleUrl: "./search.scss",
  templateUrl: "./search.html",
})
export class Search implements OnInit {
  public showAllFilterOptions = false;
  public selectedLanguage = "de"; // Default language is German
  public languages = [
    { code: "de", label: "Deutsch" },
    { code: "en", label: "English" },
  ];

  private _page: number = 0;

  public dataLoaded: boolean = false;
  public searchQuery: string = "";
  public titleQuery: string = "";
  public doExcludeTitleQuery: boolean = false;
  public authorQuery: string = "";
  public doExcludeAuthorQuery: boolean = false;
  public publisherQuery: string = "";
  public doExcludePublisherQuery: boolean = false;
  public subjectQuery: string = "";
  public doExcludeSubjectQuery: boolean = false;
  public isbnQuery: string = "";

  public searchResults: WritableSignal<undefined | IBookSearchResult> =
    signal(undefined);

  private readonly _bookSearchService = inject(BookSearchService);

  public get searchQueryIsEmpty(): boolean {
    return (
      (!this.searchQuery || this.searchQuery === "") &&
      (!this.titleQuery || this.titleQuery === "") &&
      (!this.authorQuery || this.authorQuery === "") &&
      (!this.publisherQuery || this.publisherQuery === "") &&
      (!this.subjectQuery || this.subjectQuery === "") &&
      (!this.isbnQuery || this.isbnQuery === "") &&
      this.selectedLanguage === "de"
    );
  }

  private readonly _activatedRoute = inject(ActivatedRoute);

  public ngOnInit(): void {
    const query = this._activatedRoute.snapshot.paramMap.get("search");
    if (!!query && query !== "") {
      this.searchQuery = query;
      this.onSearch();
    }
  }

  private _loadBookData(): Observable<IBookSearchResult | undefined> {
    if (this.searchQueryIsEmpty) {
      return of(undefined);
    }
    const query: IBookSearchQuery = {
      page: this._page,
      language: this.selectedLanguage,
      search: this.searchQuery,
      title: this.titleQuery,
      author: this.authorQuery,
      publisher: this.publisherQuery,
      subject: this.subjectQuery,
      isbn: this.isbnQuery,
      issn: undefined,
      negateTitle: this.doExcludeTitleQuery,
      negateAuthor: this.doExcludeAuthorQuery,
      negatePublisher: this.doExcludePublisherQuery,
      negateSubject: this.doExcludeSubjectQuery,
    };

    return this._bookSearchService.searchForBooks(query);
  }

  public onSearch(): void {
    this._page = 0;
    this._loadBookData().subscribe({
      next: (result) => {
        if (result) {
          this.dataLoaded = true;
          this.searchResults.set(result);
        } else {
          this.searchResults.set(undefined);
          this.dataLoaded = false;
        }
      },
      error: () => {
        this.searchResults.set(undefined);
        this.dataLoaded = false;
      },
    });
  }

  public loadMore(): void {
    this._page++;
    this._loadBookData().subscribe((result) => {
      const storedResults = this.searchResults();
      if (!result || !storedResults) {
        return;
      }

      const items = [...storedResults.items];
      const googleIds = new Set(items.map((book) => book.googleId));
      for (const book of result.items) {
        if (!googleIds.has(book.googleId)) {
          items.push(book);
          googleIds.add(book.googleId);
        }
      }

      this.searchResults.set({ ...storedResults, items });
    });
  }

  public clearSearch(): void {
    this.searchQuery = "";
    this.titleQuery = "";
    this.doExcludeTitleQuery = false;
    this.authorQuery = "";
    this.doExcludeAuthorQuery = false;
    this.publisherQuery = "";
    this.doExcludePublisherQuery = false;
    this.subjectQuery = "";
    this.doExcludeSubjectQuery = false;
    this.isbnQuery = "";
    this.selectedLanguage = "de";
  }
}
