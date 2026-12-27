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
  isPaused: boolean;
}
