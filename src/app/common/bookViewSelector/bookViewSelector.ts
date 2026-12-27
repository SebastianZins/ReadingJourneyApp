import { Component, input, output } from "@angular/core";
import { EBookView } from "../../core/enums/bookView.enum";

import { TooltipModule } from "primeng/tooltip";

@Component({
  imports: [TooltipModule],
  selector: "book-view-selector",
  templateUrl: "./bookViewSelector.html",
  styleUrl: "./bookViewSelector.scss",
})
export class BookViewSelector {
  readonly value = input.required<EBookView>();
  readonly disabled = input(false);
  readonly labels = input(false);
  readonly valueChange = output<EBookView>();
  protected readonly views = EBookView;
  protected readonly options = [
    {
      view: EBookView.Card,
      label: "Karten",
      path: "M3 4h7v16H3z M14 6h7 M14 11h7 M14 16h4",
    },
    {
      view: EBookView.Grid,
      label: "Kacheln",
      path: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    },
    {
      view: EBookView.List,
      label: "Liste",
      path: "M3 5h2 M9 5h12 M3 12h2 M9 12h12 M3 19h2 M9 19h12",
    },
  ];
}
