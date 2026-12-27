import { Component, computed, inject, input } from "@angular/core";
import { DatePipe } from "@angular/common";
import { MeterGroupModule } from "primeng/metergroup";
import { ButtonModule } from "primeng/button";
import { TooltipModule } from "primeng/tooltip";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import {
  EReadingStatus as Status,
  readingStatusLabels,
} from "../../core/enums/readingStatus.enum";
import { ReadingStore, duration } from "./readingStore";

@Component({
  selector: "reading-progress",
  imports: [DatePipe, MeterGroupModule, ButtonModule, TooltipModule],
  templateUrl: "./readingProgress.html",
  styleUrl: "./readingProgress.scss",
})
export class ReadingProgress {
  readonly book = input.required<IBookDetails>();
  readonly grid = input(false);
  readonly details = input(false);
  readonly store = inject(ReadingStore);
  readonly cycle = computed(() => this.store.cycles().get(this.book().id));
  readonly status = computed(
    () => this.cycle()?.status ?? this.book().status ?? Status.Unread,
  );
  readonly active = computed(
    () => this.store.active()?.bookId === this.book().id,
  );
  readonly pages = computed(
    () => this.cycle()?.readPages ?? this.book().readPages ?? 0,
  );
  readonly percent = computed(() =>
    this.book().totalPages > 0
      ? Math.min(100, Math.floor((100 * this.pages()) / this.book().totalPages))
      : null,
  );
  readonly meter = computed(() => [
    {
      label: "Gelesen",
      color: "var(--p-primary-color)",
      value: this.percent() ?? 0,
    },
  ]);
  readonly time = computed(() =>
    duration(
      (this.cycle()?.totalReadingTime ?? this.book().totalReadingTime ?? 0) +
        this.store.elapsed(this.book().id),
    ),
  );
  readonly total = computed(() =>
    duration(
      (this.cycle()?.allTimeDuration ??
        this.cycle()?.totalReadingTime ??
        this.book().totalReadingTime ??
        0) + this.store.elapsed(this.book().id),
    ),
  );
  readonly labels = readingStatusLabels;
  readonly states = Status;
  readonly duration = duration;
}
