import { EReadingStatus } from "../../enums/readingStatus.enum";

export interface IGenericBookUserData {
  readPages?: number;
  started?: number;
  finished?: number;
  totalReadingTime?: number;
  comment?: string;
  rating?: number;
  status?: EReadingStatus;
  isHidden?: boolean;
}
