import { Component, OnInit, inject } from "@angular/core";
import { LibraryComponent } from "../library/library";
import { ReadingStore } from "../../common/reading/readingStore";
import { ReadingDialogs } from "../../common/reading/readingDialogs";

@Component({
  imports: [LibraryComponent, ReadingDialogs],
  providers: [ReadingStore],
  selector: "reading-overview",
  templateUrl: "./readingOverview.html",
  styleUrl: "./readingOverview.scss",
})
export class ReadingOverviewComponent implements OnInit {
  readonly reading = inject(ReadingStore);
  ngOnInit() {
    this.reading.load();
  }
}
