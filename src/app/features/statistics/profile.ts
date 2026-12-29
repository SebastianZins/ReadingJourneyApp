import { Component, computed, input, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { NgxEchartsDirective } from "ngx-echarts";
import { APP_CONSTANTS } from "../../app.constants";
import { duration, number, Period } from "./metrics";
import { insights, Profile, Share, Weight } from "./profile.model";

@Component({
  selector: "app-reading-profile",
  imports: [RouterLink, NgxEchartsDirective],
  templateUrl: "./profile.html",
  styleUrls: ["./statistics.scss", "./profile.scss"],
})
export class ProfileComponent {
  readonly period = input.required<Period>();
  readonly previous = input.required<Period | null>();
  readonly comparison = input.required<string>();
  readonly profile = computed(() => this.period().profile);
  readonly insights = computed(() =>
    insights(this.period(), this.previous(), this.comparison()),
  );
  readonly number = number;
  readonly bookPath = "/" + APP_CONSTANTS.ROUTES.bookDetails;
  readonly views = ["Genres", "Autoren", "Buchlängen", "Wiederlesen"];
  readonly view = signal(0);
  readonly weights = ["titles", "books", "pages", "milliseconds"] as const;
  readonly names = {
    titles: "Titel",
    books: "Buchanteile",
    pages: "Seiten",
    milliseconds: "Lesezeit",
  };
  readonly weight = signal<Weight>("titles");
  readonly genre = signal("");
  readonly expanded = signal(false);
  readonly renderer = { renderer: "svg" as const };
  readonly colors = [
    "#608dc9",
    "#df8953",
    "#4da696",
    "#a284c5",
    "#c9647e",
    "#9fa656",
    "#609faf",
    "#9d8873",
  ];
  readonly rows = computed(() => {
    const p = this.profile(),
      prev = this.previous()?.profile;
    const select = (profile: Profile): Share[] => {
      if (this.view() === 1) return profile.authors;
      if (this.view() === 2) return profile.lengths;
      if (this.genre())
        return (
          profile.genres.find((g) => g.total.name === this.genre())?.children ??
          []
        );
      return profile.genres.map((g) => g.total);
    };
    const key = this.weight();
    const before = new Map(
      prev ? select(prev).map((x) => [x.name, x[key]]) : [],
    );
    const selected = select(p).filter((x) => x[key] > 0);
    if (this.view() !== 2)
      selected.sort(
        (a, b) => b[key] - a[key] || a.name.localeCompare(b.name, "de"),
      );
    const total = selected.reduce((sum, row) => sum + row[key], 0);
    return selected.map((row, i) => ({
      name: row.name,
      value: row[key],
      before: before.get(row.name) ?? 0,
      percent: (100 * row[key]) / total,
      color: this.colors[Math.min(i, 7)],
      drill:
        this.view() === 0 &&
        !this.genre() &&
        p.genres
          .find((g) => g.total.name === row.name)
          ?.children.some((c) => c.name !== "Ohne Untergenre"),
    }));
  });
  openSlice(index: number) {
    if (index === 7) {
      this.expanded.set(true);
      return;
    }
    const row = this.rows()[index];
    if (row?.drill) this.choose(0, row.name);
  }
  readonly visible = computed(() =>
    this.expanded() ? this.rows() : this.rows().slice(0, 7),
  );
  readonly pie = computed(() => {
    const rows = this.rows();
    const data = rows
      .slice(0, 7)
      .map((r) => ({ name: r.name, value: r.value }));
    if (rows.length > 7)
      data.push({
        name: "Weitere",
        value: rows.slice(7).reduce((sum, r) => sum + r.value, 0),
      });
    return {
      color: this.colors,
      tooltip: {
        trigger: "item",
        renderMode: "richText",
        confine: true,
        valueFormatter: (v: number) => this.format(v),
      },
      series: [
        {
          type: "pie",
          radius: ["52%", "86%"],
          padAngle: 2,
          itemStyle: { borderRadius: 5 },
          label: { show: false },
          data,
        },
      ],
    };
  });
  format(v: number) {
    return this.weight() === "milliseconds" ? duration(v) : number(v);
  }
  choose(view: number, genre = "") {
    this.view.set(view);
    this.genre.set(genre);
    this.expanded.set(false);
  }
}
