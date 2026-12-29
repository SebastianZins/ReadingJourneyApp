import { InfoCircle } from "@primeicons/angular/info-circle";
import { TooltipModule } from "primeng/tooltip";
import { Component, inject, output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DialogModule } from "primeng/dialog";
import { ButtonModule } from "primeng/button";
import { ReadingStore } from "./readingStore";

@Component({
  selector: "reading-dialogs",
  imports: [FormsModule, DialogModule, ButtonModule, InfoCircle, TooltipModule],
  templateUrl: "./readingDialogs.html",
  styleUrl: "./readingDialogs.scss",
})
export class ReadingDialogs {
  readonly store = inject(ReadingStore);
  readonly remove = output<void>();
  readonly hide = output<void>();
  readonly statisticsHelp =
    "Die Session bleibt im Verlauf und dein Seitenstand wird aktualisiert. Für die Statistik zählen weder die Lesezeit noch die gelesenen Seiten oder die Session selbst.";
  readonly titles = {
    position: "Seitenstand festlegen",
    stop: "Session beenden",
    switch: "Buch wechseln?",
    manual: "Session nachtragen",
    edit: "Session bearbeiten",
    delete: "Session löschen?",
    finish: "Buch fertig gelesen?",
    remove: "Aus Bibliothek löschen?",
  };
}
