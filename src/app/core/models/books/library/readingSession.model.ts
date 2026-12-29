import { IBookDetails } from "../bookSearch/bookDetails.model";
import { EReadingStatus } from "../../../enums/readingStatus.enum";
export interface IReadingSession {
  id: string;
  createdAt: number;
  updatedAt: number;
  /** Provider book ID. */
  bookId: string;
  userId: string;
  sessionStart: number;
  sessionStartPage: number;
  sessionEnd: number | null;
  sessionEndPage: number | null;
  pagesRead: number;
  cycleId?: string;
  excludeFromStatistics?: boolean;
}

export interface ReadingCycle {
  id: string;
  bookId: string;
  status: EReadingStatus;
  readPages: number;
  started: number;
  finished?: number;
  totalReadingTime: number;
  allTimeDuration?: number;
  lastRead?: number;
  lastDuration: number;
  positivePages: number;
  sessionCount: number;
}
export interface ReadingHome {
  session: IReadingSession | null;
  sessionBook: IBookDetails | null;
  books: IBookDetails[];
}
export interface ReadingSummary {
  home?: ReadingHome;
  active?: IReadingSession;
  cycles: ReadingCycle[];
  count: number;
}
export interface ReadingAction {
  action:
    | "initial"
    | "position"
    | "start"
    | "stop"
    | "edit"
    | "manual"
    | "delete"
    | "status";
  bookId: string;
  sessionId?: string;
  version?: number;
  pages?: number;
  start?: number;
  end?: number;
  status?: EReadingStatus;
  newCycle?: boolean;
  excludeFromStatistics?: boolean;
}
