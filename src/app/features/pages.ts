import { Component, inject } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { ButtonModule } from "primeng/button";
import { ThemeService } from "../core/theme.service";
@Component({
  template: `<section>
    <h1>{{ data["title"] }}</h1>
    <p>{{ data["description"] }}</p>
  </section>`,
})
export class Placeholder {
  readonly data = inject(ActivatedRoute).snapshot.data;
}
@Component({
  imports: [ButtonModule],
  template: `<section>
    <h1>Einstellungen</h1>
    <button pButton (click)="theme.toggle()">
      {{
        theme.dark() ? "Hellen Modus aktivieren" : "Dunklen Modus aktivieren"
      }}
    </button>
  </section>`,
})
export class Settings {
  readonly theme = inject(ThemeService);
}
