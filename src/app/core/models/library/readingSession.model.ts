export interface IReadingSession {
  id: string;
  createdAt: number;
  updatedAt: number;
  /** Internal library item ID. */
  bookId: string;
  userId: string;
  sessionStart: number;
  sessionStartPage: number;
  sessionEnd: number | null;
  sessionEndPage: number | null;
  isPaused: boolean;
}
