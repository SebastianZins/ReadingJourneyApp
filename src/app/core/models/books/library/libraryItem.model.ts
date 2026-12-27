import { IBookDetails } from "../bookSearch/bookDetails.model";

export interface ILibraryItem extends IBookDetails {
  // book data
  created?: number;
  updated?: number;
}
