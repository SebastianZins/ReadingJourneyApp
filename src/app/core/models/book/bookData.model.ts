export interface IBookData {
  id: string;
  kind: string | null;
  googleId: string | null;
  googleEtag: string | null;
  title: string | null;
  subtitle: string | null;
  authors: string[] | null;
  publisher: string | null;
  publishedDate: string | null;
  description: string | null;
  isbn10: string | null;
  isbn13: string | null;
  pageCount: number | null;
  printType: string | null;
  categories: string[] | null;
  maturityRating: string | null;
  smallThumbnail: string | null;
  thumbnail: string | null;
  language: string | null;
}
