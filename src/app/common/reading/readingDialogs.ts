import { Component, inject, output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DialogModule } from "primeng/dialog";
import { ButtonModule } from "primeng/button";
import { ReadingStore } from "./readingStore";

@Component({
  selector: "reading-dialogs",
  imports: [FormsModule, DialogModule, ButtonModule],
  templateUrl: "./readingDialogs.html",
  styleUrl: "./readingDialogs.scss",
})
export class ReadingDialogs {
  readonly store = inject(ReadingStore);
  readonly remove = output<void>();
  readonly hide = output<void>();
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
