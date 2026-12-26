import { EReadingStatus } from "../../enums/readingStatus.enum";

export interface ILibraryItem {
  id?: string;
  createdAt?: number;
  updatedAt?: number;
  bookId: string;
  totalPages: number;
  title: string;
  subtitle?: string;
  authors: string[];
  publisher?: string;
  publishedDate?: string;
  categories: string[];
  readPages?: number;
  started?: number;
  finished?: number;
  totalReadingTime?: number;
  comment?: string;
  rating?: number;
  status: EReadingStatus;
  isHidden?: boolean;
}
