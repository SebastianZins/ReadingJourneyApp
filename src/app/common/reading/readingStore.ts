import {
  computed,
  DestroyRef,
  inject,
  Injectable,
  signal,
} from "@angular/core";
import { firstValueFrom, Subject, map, Observable } from "rxjs";
import { ReadingSessionService } from "../../core/services/readingSession/readingSession.service";
import { LibraryService } from "../../core/services/library/library.service";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import {
  IReadingSession,
  ReadingSummary,
  ReadingAction,
} from "../../core/models/books/library/readingSession.model";
import { EReadingStatus as Status } from "../../core/enums/readingStatus.enum";

export function duration(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

function localTime(ms: number) {
  const d = new Date(ms);
  return new Date(ms - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19);
}

type Dialog =
  | "position"
  | "stop"
  | "switch"
  | "manual"
  | "edit"
  | "delete"
  | "finish"
  | "remove";
@Injectable()
export class ReadingStore {
  readonly api = inject(ReadingSessionService);
  readonly library = inject(LibraryService);
  readonly summary = signal<ReadingSummary>({ cycles: [], count: 0 });
  readonly active = computed(() => this.summary().active);
  readonly cycles = computed(
    () =>
      new Map([...this.summary().cycles].reverse().map((c) => [c.bookId, c])),
  );
  readonly now = signal(Date.now());
  readonly busy = signal(false);
  readonly ready = signal(false);
  readonly error = signal("");
  readonly changed = new Subject<void>();
  readonly modal = signal<Dialog | null>(null);
  target!: IBookDetails;
  session?: IReadingSession;
  start = "";
  end = "";
  pages: number | null = null;
  newCycle = false;
  position = false;
  initial = false;
  finished = false;
  excludeFromStatistics = false;

  get delta(): number | null {
    if (this.pages == null) return null;
    return this.pages - (this.position ? this.session!.sessionStartPage : 0);
  }
  setPosition(position: boolean) {
    const value = this.delta;
    this.position = position;
    if (value != null)
      this.pages = value + (position ? this.session!.sessionStartPage : 0);
  }
  setFinished(finished: boolean) {
    this.finished = finished;
    if (
      finished &&
      this.modal() === "stop" &&
      this.target.totalPages > 0 &&
      this.pages == null
    ) {
      this.pages =
        this.target.totalPages -
        (this.position ? 0 : this.session!.sessionStartPage);
    }
  }
  private bookId?: string;
  private home = false;

  loadHome() {
    this.home = true;
    this.load();
  }
  private request = 0;
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearInterval(this.timer);
      this.changed.complete();
      this.request++;
    });
  }

  load(bookId?: string) {
    this.bookId = bookId;
    const request = ++this.request;
    this.ready.set(false);
    const source: Observable<ReadingSummary> = this.home
      ? this.api.home().pipe(
          map((home) => ({
            home,
            active:
              home.session && home.session.sessionEnd == null
                ? home.session
                : undefined,
            cycles: [],
            count: 0,
          })),
        )
      : this.api.summary(bookId);
    source.subscribe({
      next: (data) => {
        if (request !== this.request) return;
        this.summary.set(data);
        this.ready.set(true);
        clearInterval(this.timer);
        this.now.set(Date.now());
        if (data.active)
          this.timer = setInterval(() => this.now.set(Date.now()), 1000);
        this.changed.next();
      },
      error: () => this.error.set("Lesedaten konnten nicht geladen werden."),
    });
  }

  elapsed(id: string) {
    const active = this.active();
    return active?.bookId === id
      ? Math.max(0, this.now() - active.sessionStart)
      : 0;
  }

  begin(book: IBookDetails, newCycle = false) {
    if (this.active()?.bookId === book.id) return;
    this.newCycle = newCycle;
    if (this.active()) this.open("switch", book, this.active());
    else void this.run(book, { action: "start", bookId: book.id, newCycle });
  }

  open(mode: Dialog, book: IBookDetails, session?: IReadingSession) {
    this.target = book;
    this.initial = false;
    this.position = false;
    this.finished = false;
    this.session = session;
    this.excludeFromStatistics = session?.excludeFromStatistics ?? false;
    this.pages =
      mode === "position"
        ? (book.readPages ?? 0)
        : mode === "edit"
          ? (session?.pagesRead ?? 0)
          : null;
    this.start = localTime(session?.sessionStart ?? Date.now() - 1800000);
    this.end = localTime(session?.sessionEnd ?? Date.now());
    this.error.set("");
    this.modal.set(mode);
  }

  status(book: IBookDetails, status: Status) {
    return this.run(book, { action: "status", bookId: book.id, status });
  }

  submit(discard = false) {
    const mode = this.modal(),
      row = this.session,
      book = this.target;
    if (!mode || mode === "remove") return;
    if (mode === "finish") return this.status(book, Status.Finished);
    const action = mode === "switch" ? (discard ? "delete" : "stop") : mode;
    const command: ReadingAction = {
      action: action === "position" && this.initial ? "initial" : action,
      bookId: row?.bookId ?? book.id,
      sessionId: row?.id,
      version: row?.updatedAt,
    };
    if (action === "manual" || action === "edit" || action === "stop")
      command.excludeFromStatistics = this.excludeFromStatistics;
    const finish = action === "stop" && this.finished;
    if (finish) command.status = Status.Finished;
    if (
      action !== "delete" &&
      !(finish && mode === "switch" && this.pages == null)
    ) {
      if (this.pages == null || !Number.isInteger(this.pages)) {
        this.error.set("Bitte eine ganze Seitenzahl eingeben.");
        return;
      }
      if (
        action === "position" &&
        (this.pages < 0 ||
          (book.totalPages > 0 && this.pages > book.totalPages))
      ) {
        this.error.set("Die Seite muss innerhalb des Buchs liegen.");
        return;
      }
      command.pages = this.delta!;
    }
    if (action === "manual" || action === "edit") {
      // datetime-local displays seconds. Keep the original millisecond precision on flag-only edits.
      command.start =
        row && this.start === localTime(row.sessionStart)
          ? row.sessionStart
          : Date.parse(this.start);
      command.end =
        row?.sessionEnd != null && this.end === localTime(row.sessionEnd)
          ? row.sessionEnd
          : Date.parse(this.end);
      if (!(command.start < command.end && command.end <= Date.now())) {
        this.error.set(
          "Start und Ende prüfen. Die Session muss in der Vergangenheit liegen.",
        );
        return;
      }
    }
    return this.run(book, command, mode === "switch");
  }

  private async run(
    book: IBookDetails,
    command: ReadingAction,
    switching = false,
  ) {
    if (this.busy() || !this.ready()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      if (book.status == null) {
        await firstValueFrom(this.library.addToLibrary(book, false));
      }
      await firstValueFrom(this.api.change(command));
      if (switching)
        await firstValueFrom(
          this.api.change({
            action: "start",
            bookId: book.id,
            newCycle: this.newCycle,
          }),
        );
      this.modal.set(null);
      if (
        command.action === "stop" &&
        command.status !== Status.Finished &&
        !switching &&
        book.totalPages > 0 &&
        this.session!.sessionStartPage + (command.pages ?? 0) ===
          book.totalPages
      )
        this.open("finish", book);
    } catch (e) {
      const status = (e as { status: number }).status;
      this.error.set(
        status === 400
          ? "Seitenzahl oder Zeitraum ungültig. Sessions dürfen sich nicht überschneiden."
          : "Die Lesedaten haben sich geändert oder konnten nicht gespeichert werden. Bitte erneut prüfen.",
      );
      if (status !== 400) this.modal.set(null);
    } finally {
      this.load(this.bookId);
      this.busy.set(false);
    }
  }
}
