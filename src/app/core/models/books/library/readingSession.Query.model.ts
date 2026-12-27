export interface IReadingSessionQuery {
  bookId?: string | null;
  orderBy?: string;
  orderAscending?: boolean;
  skip?: number;
  limit?: number;
  onlyRunning?: boolean;
  onlyPaused?: boolean;
}
