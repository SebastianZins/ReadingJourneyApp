import {
  WritableSignal,
  linkedSignal,
  Component,
  computed,
  inject,
  signal,
} from "@angular/core";
import { normalizeCoverUrl } from "../../core/helper/normalizeCoverUrl.helper";
import { LibraryService } from "../../core/services/library/library.service";
import { EReadingStatus } from "../../core/enums/readingStatus.enum";
import { IBookData } from "../../core/models/book/bookData.model";
import { APP_CONSTANTS } from "../../app.constants";
import { TextareaModule } from "primeng/textarea";
import { ActivatedRoute } from "@angular/router";
import { Book } from "@primeicons/angular/book";
import { ButtonModule } from "primeng/button";
import { RatingModule } from "primeng/rating";
import { FormsModule } from "@angular/forms";
import { EMPTY, map } from "rxjs";

@Component({
  imports: [Book, ButtonModule, RatingModule, FormsModule, TextareaModule],
  selector: "book-details",
  styleUrl: "./bookDetails.scss",
  templateUrl: "./bookDetails.html",
})
export class BookDetails {
  private _libraryService = inject(LibraryService);

  public readonly bookData: WritableSignal<IBookData | undefined> =
    signal(undefined);

  constructor() {
    inject(ActivatedRoute)
      .data.pipe(map(({ bookData }) => bookData as IBookData))
      .subscribe((data) => {
        this.bookData.set(data);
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
        value: APP_CONSTANTS.LANGUAGES.find((l) => l.code === book.language)!
          .label,
      },
      { label: "Seiten", value: book.pageCount },
      {
        label: "Publikationstyp",
        value:
          book.printType &&
          (APP_CONSTANTS.PUBLICATION_TYPES[book.printType] ?? book.printType),
      },
      {
        label: "Alterseinstufung",
        value:
          book.maturityRating &&
          (APP_CONSTANTS.MATURITY_RATINGS[book.maturityRating] ??
            book.maturityRating),
      },
      { label: "ISBN-13", value: book.isbn13 },
      { label: "ISBN-10", value: book.isbn10 },
    ].filter(({ value }) => value != null && value !== "");
  });

  protected readonly coverUrl = linkedSignal(() =>
    normalizeCoverUrl(this.bookData()?.thumbnail),
  );

  public addToLibrary(): void {
    this._libraryService.addToLibrary(this.bookData()!, false).subscribe(() => {
      this.bookData.update((data) => {
        if (data) {
          data.status = EReadingStatus.Unread;
        }
        return data;
      });
    });
  }

  public removeFromLibrary(): void {
    this._libraryService
      .removeFromLibrary(this.bookData()!.id)
      .subscribe(() => {
        this.bookData.update((data) => {
          if (data) {
            data.status = undefined;
          }
          return data;
        });
      });
  }

  public startReading(): void {
    this._libraryService.addToLibrary(this.bookData()!, true).subscribe(() => {
      this.bookData.update((data) => {
        if (data) {
          data.status = EReadingStatus.Reading;
        }
        return data;
      });
    });
  }

  public updateRating(rating: number): void {
    this.bookData.update((data) => {
      if (data) {
        data.rating = rating;
      }
      return data;
    });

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
    this.bookData.update((data) => {
      if (data) {
        data.comment = comment;
      }
      return data;
    });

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
