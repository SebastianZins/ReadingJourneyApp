import { IBookData } from "./bookData.model";

export interface IBookSearchResult {
  totalCount: number;
  items: IBookData[];
}
