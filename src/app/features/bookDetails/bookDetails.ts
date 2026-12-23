import { IBookData } from "../../core/models/book/bookData.model";
import { Component, computed, inject, linkedSignal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute } from "@angular/router";
import { Book } from "@primeicons/angular/book";
import { map } from "rxjs";

const publicationTypes: Partial<Record<string, string>> = {
  BOOK: "Buch",
  MAGAZINE: "Zeitschrift",
};

const maturityRatings: Partial<Record<string, string>> = {
  NOT_MATURE: "Nicht als Erwachseneninhalt eingestuft",
  MATURE: "Für Erwachsene",
};

const languageNames = new Intl.DisplayNames("de", { type: "language" });

function formatLanguage(code: string | null): string | null {
  if (!code) return null;
  try {
    const name = languageNames.of(code);
    return name && name !== code ? `${name} (${code})` : code;
  } catch {
    return code;
  }
}

function normalizeCoverUrl(url: string | null | undefined): string | undefined {
  const source = url?.trim();
  if (!source || !/^https?:\/\//i.test(source)) return undefined;
  return source.replace(
    /^http:\/\/books\.google\.com\//i,
    "https://books.google.com/",
  );
}

@Component({
  imports: [Book],
  selector: "book-details",
  styleUrl: "./bookDetails.scss",
  templateUrl: "./bookDetails.html",
})
export class BookDetails {
  protected readonly bookData = toSignal(
    inject(ActivatedRoute).data.pipe(
      map(({ bookData }) => bookData as IBookData),
    ),
  );

  protected readonly categoryLabels = computed(() => {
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

  protected readonly facts = computed(() => {
    const book = this.bookData();
    if (!book) return [];

    return [
      { label: "Verlag", value: book.publisher },
      { label: "Erschienen", value: book.publishedDate },
      { label: "Sprache", value: formatLanguage(book.language) },
      { label: "Seiten", value: book.pageCount },
      {
        label: "Publikationstyp",
        value:
          book.printType &&
          (publicationTypes[book.printType] ?? book.printType),
      },
      {
        label: "Alterseinstufung",
        value:
          book.maturityRating &&
          (maturityRatings[book.maturityRating] ?? book.maturityRating),
      },
      { label: "ISBN-13", value: book.isbn13 },
      { label: "ISBN-10", value: book.isbn10 },
    ].filter(({ value }) => value != null && value !== "");
  });

  private readonly coverCandidates = computed(() => {
    const book = this.bookData();
    const sources = [
      normalizeCoverUrl(book?.thumbnail),
      normalizeCoverUrl(book?.smallThumbnail),
    ];
    return [...new Set(sources.filter((url) => url !== undefined))];
  });

  private readonly coverIndex = linkedSignal({
    source: this.coverCandidates,
    computation: () => 0,
  });
  protected readonly coverUrl = computed(
    () => this.coverCandidates()[this.coverIndex()],
  );

  protected loadNextCover(failedUrl: string): void {
    if (failedUrl === this.coverUrl()) {
      this.coverIndex.update((index) => index + 1);
    }
  }
}
