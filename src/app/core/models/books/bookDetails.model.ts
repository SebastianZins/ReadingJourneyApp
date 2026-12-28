export interface IGenericBookDetails {
  id: string;
  title: string;
  subtitle?: string;
  authors: string[];
  publisher?: string;
  publishedDate?: string;
  description?: string;
  issn?: string;
  isbn10?: string;
  isbn13?: string;
  smallThumbnail?: string;
  thumbnail?: string;
  language?: string;
  maturityRating?: string;
  categories: string[];
  totalPages: number;
}
