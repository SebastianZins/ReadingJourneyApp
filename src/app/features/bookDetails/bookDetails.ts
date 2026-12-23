import { normalizeCoverUrl } from "../../core/helper/normalizeCoverUrl.helper";
import { Component, computed, inject, linkedSignal } from "@angular/core";
import { IBookData } from "../../core/models/book/bookData.model";
import { toSignal } from "@angular/core/rxjs-interop";
import { APP_CONSTANTS } from "../../app.constants";
import { ActivatedRoute } from "@angular/router";
import { Book } from "@primeicons/angular/book";
import { ButtonModule } from "primeng/button";
import { map } from "rxjs";

@Component({
  imports: [Book, ButtonModule],
  selector: "book-details",
  styleUrl: "./bookDetails.scss",
  templateUrl: "./bookDetails.html",
})
export class BookDetails {
  public readonly bookData = toSignal(
    inject(ActivatedRoute).data.pipe(
      map(({ bookData }) => bookData as IBookData),
    ),
  );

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
}
