import {
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  DestroyRef,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { HttpParams } from "@angular/common/http";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { APP_CONSTANTS } from "../../app.constants";
import { HttpService } from "../../core/services/http/http.service";
import { number, Period } from "./metrics";
import { Goals, calendar, emptyGoals } from "./profile.model";

@Component({
  selector: "app-reading-goals",
  imports: [FormsModule],
  templateUrl: "./goals.html",
  styleUrls: ["./statistics.scss", "./goals.scss"],
})
export class GoalsComponent {
  private readonly http = inject(HttpService);
  private readonly destroy = inject(DestroyRef);
  readonly period = input.required<Period>();
  readonly title = input.required<string>();
  readonly monthly = input.required<boolean>();
  readonly ongoing = input.required<boolean>();
  readonly goals = input.required<Goals>();
  readonly saved = output<Goals>();
  readonly showPace = output<"books" | "pages" | "milliseconds">();
  readonly number = number;
  readonly keys = ["books", "pages", "minutes", "days"] as const;
  readonly labels = {
    books: "Bücher",
    pages: "Seiten",
    minutes: "Minuten pro Tag",
    days: "Lesetage",
  };
  readonly editing = signal(false);
  readonly busy = signal(false);
  readonly error = signal(false);
  draft = { ...emptyGoals };
  readonly active = computed(() => this.keys.filter((k) => !!this.goals()[k]));
  readonly span = computed(() => {
    const h = this.period().habits!;
    return calendar(h.start, h.end, this.monthly());
  });
  readonly progress = computed(() => {
    const p = this.period(),
      h = p.habits!;
    const { total, elapsed } = this.span();
    return this.active().map((key) => {
      const goal = this.goals()[key]!;
      const daily = key === "minutes";
      const value =
        key === "days"
          ? h.calendar.length
          : daily
            ? h.calendar.filter((d) => d.activity.milliseconds >= goal * 60000)
                .length
            : p.total[key];
      const target = daily ? total : goal;
      const forecast =
        this.ongoing() && elapsed < total && value > 0
          ? key === "books"
            ? (value * total) / elapsed
            : Math.round((value * total) / elapsed)
          : null;
      return {
        key,
        goal,
        value,
        target,
        forecast,
        percent: (100 * value) / target,
      };
    });
  });
  edit() {
    this.draft = { ...this.goals() };
    this.error.set(false);
    this.editing.set(true);
  }
  save() {
    if (this.busy()) return;
    const date = new Date(this.period().habits!.start);
    let params = new HttpParams().set("year", date.getUTCFullYear());
    if (this.monthly()) params = params.set("month", date.getUTCMonth() + 1);
    const payload = { ...this.draft };
    this.busy.set(true);
    this.error.set(false);
    this.http
      .create<void>(
        APP_CONSTANTS.API.readingSession + "/statistics/goals",
        payload,
        params,
      )
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: () => {
          this.saved.emit(payload);
          this.editing.set(false);
          this.busy.set(false);
        },
        error: () => {
          this.busy.set(false);
          this.error.set(true);
        },
      });
  }
}
