import { EReadingStatus } from "../../../enums/readingStatus.enum";

export interface IBookSearchQuery {
  language?: string;
  search?: string;
  title?: string;
  author?: string;
  publisher?: string;
  subject?: string;
  isbn?: string;
  issn?: string;
  status?: EReadingStatus;
}

export function bookSearchQueryIsEmpty(query: IBookSearchQuery): boolean {
  return (
    ![
      query.search,
      query.title,
      query.author,
      query.publisher,
      query.subject,
      query.isbn,
      query.issn,
    ].some((value) => value?.trim()) && query.status == null
  );
}
