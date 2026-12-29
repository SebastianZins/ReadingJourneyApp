import { DialogModule } from "primeng/dialog";
import { EyeSlash } from "@primeicons/angular/eye-slash";
import { Link } from "@primeicons/angular/link";
import { nfcLink, NfcVisit } from "../../core/helper/nfcLink";
import { Trash } from "@primeicons/angular/trash";
import { Pencil } from "@primeicons/angular/pencil";
import { Stop } from "@primeicons/angular/stop";
import { TooltipModule } from "primeng/tooltip";
import { ReadingProgress } from "../../common/reading/readingProgress";
import { ReadingDialogs } from "../../common/reading/readingDialogs";
import { ReadingStore, duration } from "../../common/reading/readingStore";
import { IReadingSession } from "../../core/models/books/library/readingSession.model";
import { DatePipe } from "@angular/common";
import { ScrollerModule } from "primeng/scroller";
import {
  WritableSignal,
  linkedSignal,
  Component,
  computed,
  signal,
  inject,
} from "@angular/core";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import { normalizeCoverUrl } from "../../core/helper/normalizeCoverUrl.helper";
import { LibraryService } from "../../core/services/library/library.service";
import { EReadingStatus } from "../../core/enums/readingStatus.enum";
import { APP_CONSTANTS } from "../../app.constants";
import { TextareaModule } from "primeng/textarea";
import { ActivatedRoute, Router } from "@angular/router";
import { Book } from "@primeicons/angular/book";
import { ButtonModule } from "primeng/button";
import { RatingModule } from "primeng/rating";
import { FormsModule } from "@angular/forms";
import { map, EMPTY } from "rxjs";

@Component({
  providers: [ReadingStore],
  imports: [
    Link,
    EyeSlash,
    DialogModule,
    Trash,
    Pencil,
    Stop,
    TooltipModule,
    ReadingDialogs,
    ReadingProgress,
    ScrollerModule,
    DatePipe,
    Book,
    ButtonModule,
    RatingModule,
    FormsModule,
    TextareaModule,
  ],
  selector: "book-details",
  styleUrl: "./bookDetails.scss",
  templateUrl: "./bookDetails.html",
})
export class BookDetails {
  private _libraryService = inject(LibraryService);

  public readonly bookData: WritableSignal<IBookDetails | undefined> =
    signal(undefined);

  readonly reading = inject(ReadingStore);
  readonly rowHeight = 76;
  readonly rows = signal<(IReadingSession | undefined)[]>([]);
  readonly duration = duration;
  readonly scrollHeight = computed(
    () => Math.min(4, this.rows().length) * this.rowHeight + "px",
  );
  private pages = new Set<number>();
  loadRows(event: { first?: number; last?: number } = {}) {
    const bookId = this.bookData()?.id;
    if (!bookId) return;
    const pages = this.pages;
    const limit = 40;
    for (
      let skip = Math.floor((event.first ?? 0) / limit) * limit;
      skip < Math.min(this.rows().length, event.last ?? limit);
      skip += limit
    ) {
      if (pages.has(skip)) continue;
      pages.add(skip);
      this.reading.api
        .getSessions({
          bookId,
          skip,
          limit,
          orderBy: "sessionStart",
          orderAscending: false,
        })
        .subscribe({
          next: (items) => {
            if (this.pages !== pages) return;
            this.rows.update((rows) => {
              const next = rows.slice();
              next.splice(skip, items.length, ...items);
              return next;
            });
          },
          error: () => {
            pages.delete(skip);
            this.reading.error.set("Sessions konnten nicht geladen werden.");
          },
        });
    }
  }

  readonly nfcInfo = signal(false);
  readonly manualLink = signal("");
  async copyNfcLink(id: string) {
    const link = nfcLink(id);
    try {
      await navigator.clipboard.writeText(link);
      if (this.bookData()?.id !== id) return;
      this.manualLink.set("");
      this.nfcInfo.set(true);
    } catch {
      if (this.bookData()?.id !== id) return;
      this.manualLink.set(link);
      this.nfcInfo.set(true);
    }
  }

  constructor() {
    const router = inject(Router);
    let pendingNfc = false;
    this.reading.changed.subscribe(() => {
      const book = this.bookData();
      const cycle = book && this.reading.cycles().get(book.id);
      if (book && cycle)
        this.bookData.set({
          ...book,
          status: cycle.status,
          readPages: cycle.readPages,
          totalReadingTime: cycle.totalReadingTime,
          started: cycle.started,
          finished: cycle.finished,
        });
      this.pages = new Set();
      this.rows.set(new Array(this.reading.summary().count));
      this.loadRows();
      if (book && pendingNfc) {
        pendingNfc = false;
        const active = this.reading.active();
        if (active?.bookId === book.id) this.reading.open("stop", book, active);
        else this.reading.begin(book);
      }
    });
    inject(ActivatedRoute)
      .data.pipe(map(({ bookData }) => bookData as IBookDetails))
      .subscribe((data) => {
        const visit = router.currentNavigation()?.extras.info;
        pendingNfc = visit instanceof NfcVisit && visit.bookId === data.id;
        this.nfcInfo.set(false);
        this.manualLink.set("");
        this.bookData.set(data);
        this.reading.modal.set(null);
        this.reading.load(data.id);
      });
  }

  // transform category labels -> improve readability
  public readonly categoryLabels = computed(() => {
    const labels = new Map<string, string>();
    for (const category of this.bookData()?.categories ?? []) {
      const path = category.trim();
      if (!path) continue;
      const levels = path.split(/\s+\/\s+/);
      if (
        levels.length > 1 &&
        /^(general|allgemein)$/i.test(levels.at(-1) ?? "")
      ) {
        levels.pop();
      }

      const label = levels.slice(levels.length > 2 ? -2 : -1).join(" › ");
      const key = label.toLowerCase();
      if (!labels.has(key)) labels.set(key, label);
    }
    return [...labels.values()];
  });

  public readonly facts = computed(() => {
    const book = this.bookData();
    if (!book) return [];

    return [
      { label: "Verlag", value: book.publisher },
      { label: "Erschienen", value: book.publishedDate },
      {
        label: "Sprache",
        value:
          APP_CONSTANTS.LANGUAGES.find((l) => l.code === book.language)
            ?.label ?? book.language,
      },
      { label: "Seiten", value: book.totalPages },
      {
        label: "Alterseinstufung",
        value:
          book.maturityRating &&
          (APP_CONSTANTS.MATURITY_RATINGS[book.maturityRating] ??
            book.maturityRating),
      },
      { label: "ISBN-13", value: book.isbn13 },
      { label: "ISBN-10", value: book.isbn10 },
      { label: "ISSN", value: book.issn },
    ].filter(({ value }) => value != null && value !== "");
  });

  protected readonly coverUrl = linkedSignal(() =>
    normalizeCoverUrl(this.bookData()?.thumbnail),
  );

  public addToLibrary(): void {
    this._libraryService.addToLibrary(this.bookData()!, false).subscribe(() => {
      this.bookData.update((data) =>
        data ? { ...data, status: EReadingStatus.Unread } : data,
      );
    });
  }

  public removeFromLibrary() {
    const book = this.bookData()!;
    if (!this.reading.ready() || this.reading.busy()) return;
    if (
      this.reading.summary().count ||
      book.comment?.trim() ||
      book.rating != null
    )
      this.reading.open("remove", book);
    else this.confirmRemoval();
  }

  confirmRemoval(hide = false) {
    const book = this.bookData()!;
    this.reading.modal.set(null);
    (hide
      ? this._libraryService.hideFromLibrary(book.id)
      : this._libraryService.removeFromLibrary(book.id)
    ).subscribe(() => {
      if (this.bookData()?.id !== book.id) return;
      this.bookData.set(
        hide
          ? { ...book, isHidden: true }
          : {
              ...book,
              status: undefined,
              readPages: undefined,
              started: undefined,
              finished: undefined,
              totalReadingTime: undefined,
              comment: undefined,
              rating: undefined,
              isHidden: undefined,
            },
      );
      this.reading.load(book.id);
    });
  }
  show() {
    const book = this.bookData()!;
    this._libraryService
      .showInLibrary(book.id)
      .subscribe(() => this.bookData.set({ ...book, isHidden: false }));
  }

  public updateRating(rating: number): void {
    this.bookData.update((data) => (data ? { ...data, rating: rating } : data));

    if (!this.bookData()?.rating) {
      return;
    }

    if (!this.isInLibrary) {
      this.addToLibrary();
    } else {
      this._libraryService
        .updateRating(this.bookData()!.id, this.bookData()!.rating!)
        .subscribe(() => EMPTY);
    }
  }

  public updateComment(comment: string): void {
    this.bookData.update((data) =>
      data ? { ...data, comment: comment } : data,
    );

    if (!this.bookData()?.comment) {
      return;
    }

    if (!this.isInLibrary) {
      this.addToLibrary();
    } else {
      this._libraryService
        .updateComment(this.bookData()!.id, this.bookData()!.comment!)
        .subscribe(() => EMPTY);
    }
  }

  public get isInLibrary(): boolean {
    return (
      this.bookData()?.status !== undefined && this.bookData()?.status !== null
    );
  }
}
