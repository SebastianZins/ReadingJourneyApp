import { expect, it } from "vitest";
import { convertToParamMap } from "@angular/router";
import { EReadingStatus } from "../../enums/readingStatus.enum";
import {
  BookSort,
  librarySortFields,
  searchSortFields,
  sortSearchResults,
} from "./bookSort";

const a = {
  id: "b",
  title: "Alpha",
  subtitle: "Anfang",
  authors: ["Anna", "Z"],
  language: "de",
  publisher: "A",
  categories: ["A", "Z"],
  isbn10: "123",
  publishedDate: "1998",
  totalPages: 40,
};
const z = {
  id: "a",
  title: "Zulu",
  subtitle: "Zug",
  authors: ["Zed"],
  language: "en",
  publisher: "Z",
  categories: ["Z"],
  isbn13: "987",
  publishedDate: "2020-02",
  totalPages: 50,
  status: EReadingStatus.Reading,
};

it.each([
  "title",
  "subtitle",
  "language",
  "author",
  "publisher",
  "subject",
  "isbn",
  "status",
  "publishedDate",
])("sorts %s in both directions without mutating provider order", (field) => {
  const sort = new BookSort(searchSortFields);
  const books = [z, a];
  expect(sort.restore(convertToParamMap({ orderBy: field }))).toBe(true);
  expect(sortSearchResults(books, sort)).toEqual([a, z]);
  sort.orderAscending.set(false);
  expect(sortSearchResults(books, sort)).toEqual([z, a]);
  expect(books).toEqual([z, a]);
  expect(librarySortFields).toHaveProperty(field);
});

it("keeps missing values last, breaks ties by id and rejects library-only fields in search", () => {
  const sort = new BookSort(searchSortFields);
  expect(sort.restore(convertToParamMap({ orderBy: "lastRead" }))).toBe(false);
  expect(sort.routeParams()).toEqual({});
  const missing = { ...a, id: "0", publishedDate: undefined };
  const tied = { ...z, publishedDate: a.publishedDate };
  sort.orderBy.set("publishedDate");
  for (const direction of [true, false]) {
    sort.orderAscending.set(direction);
    expect(sortSearchResults([missing, a, tied], sort)).toEqual([
      tied,
      a,
      missing,
    ]);
  }
});
