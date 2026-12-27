import { signal } from "@angular/core";
import { ParamMap } from "@angular/router";
import { IBookDetails } from "./bookSearch/bookDetails.model";
import { EReadingStatus } from "../../enums/readingStatus.enum";

const fields = {
  language: "Sprache",
  title: "Titel",
  subtitle: "Untertitel",
  author: "Autor",
  publisher: "Verlag",
  subject: "Kategorie",
  isbn: "ISBN",
  status: "Lesestatus",
  publishedDate: "Erscheinungsdatum",
};

export const searchSortFields = { relevance: "Trefferreihenfolge", ...fields };
export const librarySortFields = {
  createdAt: "Hinzugefügt am",
  lastRead: "Zuletzt gelesen",
  updatedAt: "Zuletzt aktualisiert",
  ...fields,
};

export class BookSort {
  readonly options: { value: string; label: string }[];
  readonly orderBy;
  readonly orderAscending = signal(true);

  constructor(
    labels: Record<string, string>,
    private defaultAscending = true,
  ) {
    this.orderAscending.set(defaultAscending);
    this.options = Object.entries(labels).map(([value, label]) => ({
      value,
      label,
    }));
    this.orderBy = signal(this.options[0].value);
  }

  restore(params: ParamMap): boolean {
    const field = params.get("orderBy");
    if (!field || !this.options.some((option) => option.value === field))
      return false;
    this.orderBy.set(field);
    this.orderAscending.set(params.get("orderAscending") !== "false");
    return true;
  }

  routeParams() {
    if (
      this.orderBy() === this.options[0].value &&
      this.orderAscending() === this.defaultAscending
    )
      return {};
    return { orderBy: this.orderBy(), orderAscending: this.orderAscending() };
  }
}

const collator = new Intl.Collator("de", { sensitivity: "accent" });
const searchKeys: Record<
  Exclude<keyof typeof searchSortFields, "relevance">,
  (book: IBookDetails) => string | undefined
> = {
  title: (book) => book.title,
  subtitle: (book) => book.subtitle,
  language: (book) => book.language,
  author: (book) => book.authors[0],
  publisher: (book) => book.publisher,
  subject: (book) => book.categories[0],
  isbn: (book) => book.isbn13 ?? book.isbn10,
  status: (book) => String(book.status ?? EReadingStatus.Unread),
  publishedDate: (book) => book.publishedDate,
};

// Preserve provider order so changing direction never discards previously loaded pages.
export function sortSearchResults(
  books: IBookDetails[],
  sort: BookSort,
): IBookDetails[] {
  const field = sort.orderBy();
  const ascending = sort.orderAscending();
  if (field === "relevance") return ascending ? books : [...books].reverse();
  const key = searchKeys[field as keyof typeof searchKeys];
  if (!key) return books;
  return books
    .map((book) => ({ book, value: key(book)?.trim() }))
    .sort((a, b) => {
      if (a.value && !b.value) return -1;
      if (!a.value && b.value) return 1;
      const comparison = collator.compare(a.value || "", b.value || "");
      if (comparison) return ascending ? comparison : -comparison;
      return a.book.id < b.book.id ? -1 : a.book.id > b.book.id ? 1 : 0;
    })
    .map((row) => row.book);
}
