import { DialogModule } from "primeng/dialog";
import { Component, computed, inject, input, signal } from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import { DatePipe } from "@angular/common";
import { HttpParams } from "@angular/common/http";
import { RouterLink } from "@angular/router";
import { catchError, of, startWith, switchMap } from "rxjs";
import { NgxEchartsDirective } from "ngx-echarts";
import { APP_CONSTANTS } from "../../app.constants";
import { HttpService } from "../../core/services/http/http.service";
import { ThemeService } from "../../core/services/theme.service";
import { compact, duration, number } from "./metrics";
import {
  Activity,
  Entry,
  Habits,
  matrix,
  monthGrid,
  weekdays,
} from "./habits.model";

@Component({
  selector: "app-habits",
  imports: [DatePipe, RouterLink, NgxEchartsDirective, DialogModule],
  templateUrl: "./habits.html",
  styleUrls: ["./statistics.scss", "./habits.scss"],
})
export class HabitsComponent {
  private readonly http = inject(HttpService);
  private readonly theme = inject(ThemeService);
  readonly habits = input.required<Habits>();
  readonly tab = input.required<number>();
  readonly current = input.required<boolean>();
  readonly weekdays = weekdays;
  readonly yearStart = computed(() => Number(this.habits().start.slice(0, 4)));
  readonly yearEnd = computed(() => Number(this.habits().end.slice(0, 4)));
  readonly duration = duration;
  readonly number = number;
  readonly bookPath = "/" + APP_CONSTANTS.ROUTES.bookDetails;
  readonly metrics = ["sessions", "pages", "milliseconds"] as const;
  readonly names = {
    sessions: "Sessions",
    pages: "Seiten",
    milliseconds: "Lesezeit",
  };
  readonly metric = signal<keyof Activity>("milliseconds");
  readonly byHour = signal(false);
  readonly hover = signal("");
  readonly selected = signal("");
  readonly chosenYear = signal(0);
  readonly year = computed(
    () => this.chosenYear() || Number(this.habits().end.slice(0, 4)),
  );
  readonly days = computed(
    () => new Map(this.habits().calendar.map((x) => [x.date, x.activity])),
  );
  readonly elapsed = computed(
    () =>
      1 +
      (Date.parse(this.habits().end) - Date.parse(this.habits().start)) /
        86400000,
  );
  readonly grid = computed(() =>
    matrix(this.habits().hours, this.metric(), this.byHour()),
  );
  readonly months = computed(() =>
    this.tab() === 2
      ? [monthGrid(this.year(), Number(this.habits().start.slice(5, 7)) - 1)]
      : Array.from({ length: 12 }, (_, i) => monthGrid(this.year(), i)),
  );
  readonly peak = computed(() =>
    this.habits().calendar.reduce(
      (max, d) => Math.max(max, d.activity[this.metric()]),
      0,
    ),
  );
  readonly renderer = { renderer: "svg" as const };
  readonly details = toSignal(
    toObservable(this.selected).pipe(
      switchMap((date) => {
        if (!date) return of(null);
        const params = new HttpParams()
          .set("date", date)
          .set(
            "zone",
            Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
          );
        return this.http
          .get<Entry[]>(
            APP_CONSTANTS.API.readingSession + "/statistics/day",
            params,
          )
          .pipe(
            startWith(null),
            catchError(() => of("error" as const)),
          );
      }),
    ),
  );
  readonly distribution = computed(() => {
    const dark = this.theme.dark(),
      text = dark ? "#c0b7ad" : "#586373";
    return {
      color: [dark ? "#ffa563" : "#315d8c"],
      grid: { left: 70, right: 38, top: 4, bottom: 4 },
      xAxis: { type: "value", show: false },
      yAxis: {
        type: "category",
        inverse: true,
        data: ["< 10", "10–20", "20–30", "30–45", "45–60", "60–90", "≥ 90"],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: text },
      },
      series: [
        {
          type: "bar",
          barWidth: 15,
          data: this.habits().summary.histogram,
          itemStyle: { borderRadius: 5 },
          label: { show: true, position: "right", color: text },
        },
      ],
    };
  });
  changeYear(step: number) {
    this.chosenYear.set(this.year() + step);
    this.selected.set("");
  }
  color(value: number, max: number) {
    return value > 0
      ? "color-mix(in srgb, var(--primary) " +
          (25 + 75 * Math.sqrt(value / max)) +
          "%, var(--surface))"
      : "var(--secondary)";
  }
  format(value: number) {
    if (this.metric() !== "milliseconds") return compact(value);
    return value < 3600000
      ? number(value / 60000) + " min"
      : compact(value / 3600000) + " h";
  }
  label(name: string, value: number) {
    return (
      name +
      " · " +
      (this.metric() === "milliseconds"
        ? duration(value)
        : number(value) + " " + this.names[this.metric()])
    );
  }
}
