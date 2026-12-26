import { EReadingStatus } from "../../enums/readingStatus.enum";

export interface IBookData {
  // book data
  id: string;
  kind?: string;
  googleId?: string;
  googleEtag?: string;
  title?: string;
  subtitle?: string;
  authors?: string[];
  publisher?: string;
  publishedDate?: string;
  description?: string;
  isbn10?: string;
  isbn13?: string;
  pageCount?: number;
  printType?: string;
  categories?: string[];
  maturityRating?: string;
  smallThumbnail?: string;
  thumbnail?: string;
  language?: string;
  // user data
  readPages?: number;
  started?: number;
  finished?: number;
  totalReadingTime?: number;
  comment?: string;
  rating?: number;
  status?: EReadingStatus;
  isHidden?: boolean;
}
