export interface IBookSearchQuery {
  page: number;
  language?: string;
  search?: string;
  title?: string;
  author?: string;
  publisher?: string;
  subject?: string;
  isbn?: string;
  issn?: string;
  negateTitle?: boolean;
  negateAuthor?: boolean;
  negatePublisher?: boolean;
  negateSubject?: boolean;
}
