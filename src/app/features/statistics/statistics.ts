import { ProfileComponent } from "./profile";
import { GoalsComponent } from "./goals";
import { emptyGoals, pace } from "./profile.model";
import { HabitsComponent } from "./habits";
import {
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import { HttpParams } from "@angular/common/http";
import { DatePipe } from "@angular/common";
import { catchError, of, startWith, switchMap } from "rxjs";
import { NgxEchartsDirective, provideEchartsCore } from "ngx-echarts";
import * as echarts from "echarts/core";
import { LineChart, BarChart, PieChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
} from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { APP_CONSTANTS } from "../../app.constants";
import { HttpService } from "../../core/services/http/http.service";
import { ThemeService } from "../../core/services/theme.service";
import {
  autoUnit,
  compact,
  duration,
  number,
  series,
  Point,
  Period,
  StatisticsResult,
} from "./metrics";

echarts.use([
  LineChart,
  PieChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  SVGRenderer,
]);

@Component({
  imports: [
    NgxEchartsDirective,
    DatePipe,
    HabitsComponent,
    ProfileComponent,
    GoalsComponent,
  ],
  providers: [provideEchartsCore({ echarts })],
  templateUrl: "./statistics.html",
  styleUrl: "./statistics.scss",
})
export class Statistics {
  private readonly http = inject(HttpService);
  private readonly theme = inject(ThemeService);
  readonly now = new Date();
  readonly periods = ["Gesamt", "Jahr", "Monat"];
  readonly months = Array.from({ length: 12 }, (_, i) =>
    new Date(2020, i).toLocaleString("de-DE", { month: "long" }),
  );
  readonly metrics = ["pages", "milliseconds", "books", "speed"] as const;
  readonly names = {
    pages: "Seiten",
    milliseconds: "Lesezeit",
    books: "Bücher",
    speed: "Lesetempo",
  };
  readonly records = ["pages", "milliseconds", "speed"] as const;
  readonly recordNames = {
    pages: "Meiste Seiten",
    milliseconds: "Längste Lesezeit",
    speed: "Höchstes Lesetempo",
  };
  readonly number = number;
  readonly compact = compact;
  readonly duration = duration;
  readonly renderer = { renderer: "svg" as const };
  readonly tab = signal(0);
  readonly date = signal(new Date(this.now.getFullYear(), this.now.getMonth()));
  readonly metric = signal<keyof Point>("pages");
  readonly cumulative = signal(false);
  readonly compare = signal(false);
  readonly daily = signal(false);
  readonly exact = signal(false);
  readonly unit = signal<number | null>(null);
  readonly rate = signal(0);
  readonly rates = ["Stunde", "Minute", "Lesetag", "Kalendertag"];
  speed(p: Period) {
    if (this.rate() === 2) return p.perReadingDay;
    if (this.rate() === 3) return p.perCalendarDay;
    return p.total.speed == null
      ? null
      : p.total.speed / (this.rate() === 1 ? 60 : 1);
  }
  readonly retry = signal(0);
  readonly title = computed(() =>
    this.tab() === 0
      ? "Gesamt"
      : (this.tab() === 2 ? this.months[this.date().getMonth()] + " " : "") +
        this.date().getFullYear(),
  );
  readonly offset = signal(1);
  readonly comparisons = computed(() =>
    (this.tab() === 1 ? [1, 2, 3, 4, 5] : [1, 2, 3, 6, 12, 24]).map(
      (offset) => {
        const d = this.date();
        const label =
          this.tab() === 1
            ? String(d.getFullYear() - offset)
            : new Date(d.getFullYear(), d.getMonth() - offset).toLocaleString(
                "de-DE",
                { month: "long", year: "numeric" },
              );
        return { offset, label };
      },
    ),
  );
  readonly previousLabel = computed(
    () =>
      this.comparisons().find((x) => x.offset === this.offset())?.label ?? "",
  );
  readonly current = computed(
    () =>
      this.date().getFullYear() === this.now.getFullYear() &&
      (this.tab() !== 2 || this.date().getMonth() === this.now.getMonth()),
  );
  readonly result = toSignal(
    toObservable(
      computed(() => {
        this.retry();
        let params = new HttpParams().set(
          "zone",
          Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        );
        if (this.tab()) params = params.set("year", this.date().getFullYear());
        if (this.tab() && this.offset() > 1)
          params = params.set("compare", this.offset());
        if (this.tab() === 2)
          params = params.set("month", this.date().getMonth() + 1);
        return params;
      }),
    ).pipe(
      switchMap((params) =>
        this.http
          .get<StatisticsResult>(
            APP_CONSTANTS.API.readingSession + "/statistics",
            params,
          )
          .pipe(
            startWith(null),
            catchError(() => of("error" as const)),
          ),
      ),
    ),
  );
  readonly data = computed(() => {
    const r = this.result();
    return r && r !== "error" ? r : null;
  });
  readonly goals = linkedSignal(() => this.data()?.goals ?? emptyGoals);
  showPace(key: "books" | "pages" | "milliseconds") {
    this.metric.set(key);
    this.cumulative.set(true);
  }
  readonly target = computed(() => {
    const key = this.metric();
    const h = this.data()?.current.habits;
    if (
      !this.tab() ||
      !h ||
      !this.cumulative() ||
      (key !== "pages" && key !== "books")
    )
      return null;
    const goal = this.goals()[key];
    return goal
      ? pace(
          h.start,
          h.end,
          this.tab() === 2,
          goal,
          this.data()!.current.points.length,
        )
      : null;
  });
  select(i: number) {
    if (i === this.tab()) return;
    this.tab.set(i);
    this.offset.set(1);
    this.date.set(new Date(this.now.getFullYear(), this.now.getMonth()));
    this.unit.set(null);
  }
  shift(n: number) {
    const d = this.date();
    this.date.set(
      this.tab() === 1
        ? new Date(d.getFullYear() + n, 0)
        : new Date(d.getFullYear(), d.getMonth() + n),
    );
    this.unit.set(null);
  }
  cycle(ms: number) {
    this.unit.set(((this.unit() ?? autoUnit(ms)) + 5) % 6);
  }
  delta(key: keyof Point) {
    const data = this.data();
    if (!data?.previous) return "–";
    const value = (p: Period) =>
      key === "speed" ? this.speed(p) : p.total[key];
    const before = value(data.previous),
      after = value(data.current);
    if (!before || after == null) return "–";
    const diff = ((after - before) / before) * 100;
    return (diff > 0 ? "+" : "") + number(diff) + " %";
  }
  readonly options = computed(() => {
    const data = this.data();
    if (!data) return {};
    const dark = this.theme.dark(),
      color = dark ? "#ffa563" : "#315d8c",
      text = dark ? "#c0b7ad" : "#586373";
    const key = this.metric(),
      cumulative = this.cumulative() && key !== "speed";
    const previous = this.compare() ? data.previous : null;
    const count = Math.max(
      data.current.points.length,
      previous?.points.length ?? 0,
    );
    const firstMonth = data.current.firstMonth;
    const labels = Array.from({ length: count }, (_, i) =>
      firstMonth
        ? new Date(data.current.firstYear, firstMonth - 1 + i).toLocaleString(
            "de-DE",
            { month: "short", year: "2-digit" },
          )
        : this.tab() === 0
          ? String(data.current.firstYear + i)
          : this.tab() === 1
            ? this.months[i].slice(0, 3)
            : String(i + 1),
    );
    const hours =
      key === "milliseconds" &&
      Math.max(
        data.current.total.milliseconds,
        previous?.total.milliseconds ?? 0,
      ) >= 3600000;
    const divisor = key === "milliseconds" ? (hours ? 3600000 : 60000) : 1;
    const label =
      key === "milliseconds"
        ? hours
          ? "Stunden"
          : "Minuten"
        : key === "speed"
          ? "Seiten/h"
          : this.names[key];
    const bars = !cumulative && key !== "speed" && !previous;
    const plot = (points: Point[], name: string, prior = false) => ({
      name,
      type: bars ? "bar" : "line",
      data: series(points, key, cumulative, divisor),
      barMaxWidth: 44,
      itemStyle: bars ? { borderRadius: [5, 5, 0, 0] } : {},
      lineStyle: { width: prior ? 2 : 3, type: prior ? "dashed" : "solid" },
      areaStyle: cumulative && !prior ? { opacity: 0.14 } : undefined,
      showSymbol:
        points.length <= 31 || points.filter((p) => p[key] != null).length < 3,
      symbolSize: 7,
    });
    return {
      color: [color, dark ? "#80d3c7" : "#248476"],
      grid: {
        left: 8,
        right: 14,
        top: 50,
        bottom: previous || this.target() ? 55 : 12,
        containLabel: true,
      },
      tooltip: {
        trigger: "axis",
        confine: true,
        valueFormatter: (v: number | null) =>
          v == null ? "–" : number(v) + " " + label,
      },
      legend: {
        show: !!previous || !!this.target(),
        bottom: 0,
        textStyle: { color: text },
      },
      xAxis: {
        type: "category",
        data: labels,
        axisLabel: { color: text },
        axisTick: { show: false },
      },
      yAxis: {
        type: "value",
        name: label,
        nameLocation: "end",
        nameTextStyle: { align: "left", color: text },
        axisLabel: { color: text, formatter: compact },
        splitLine: { lineStyle: { color: text, opacity: 0.16 } },
      },
      series: [
        plot(data.current.points, this.title()),
        ...(previous
          ? [plot(previous.points, this.previousLabel(), true)]
          : []),
        ...(this.target()
          ? [
              {
                name: "Soll",
                type: "line",
                data: this.target(),
                symbol: "diamond",
                symbolSize: 5,
                itemStyle: { color: text },
                lineStyle: { type: "dotted", width: 2 },
              },
            ]
          : []),
      ],
    };
  });
}
