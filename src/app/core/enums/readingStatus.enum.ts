export enum EReadingStatus {
  Unread = 0,
  Reading = 1,
  Paused = 2,
  Canceled = 3,
  Finished = 4,
}

export const readingStatusLabels: Record<EReadingStatus, string> = {
  [EReadingStatus.Unread]: "Ungelesen",
  [EReadingStatus.Reading]: "Am Lesen",
  [EReadingStatus.Paused]: "Pausiert",
  [EReadingStatus.Canceled]: "Abgebrochen",
  [EReadingStatus.Finished]: "Gelesen",
};
