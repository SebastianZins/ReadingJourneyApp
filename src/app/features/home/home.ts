import {
  BarcodeScanner,
  googleScanQuery,
  PublicationCode,
} from "../../common/barcodeScanner/barcodeScanner";
import { UserService } from "../../core/services/user/user.service";
import { Search } from "@primeicons/angular/search";
import { Book } from "@primeicons/angular/book";
import { Play } from "@primeicons/angular/play";
import { Stop } from "@primeicons/angular/stop";
import { APP_CONSTANTS } from "../../app.constants";
import { Component, inject, OnInit } from "@angular/core";
import { DatePipe } from "@angular/common";
import { ButtonModule } from "primeng/button";
import { InputText } from "primeng/inputtext";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { ReadingStore, duration } from "../../common/reading/readingStore";
import { ReadingDialogs } from "../../common/reading/readingDialogs";
import { normalizeCoverUrl } from "../../core/helper/normalizeCoverUrl.helper";
import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import { EReadingStatus } from "../../core/enums/readingStatus.enum";

@Component({
  imports: [
    BarcodeScanner,
    ButtonModule,
    InputText,
    FormsModule,
    Search,
    Book,
    Play,
    Stop,
    DatePipe,
    RouterLink,
    ReadingDialogs,
  ],
  providers: [ReadingStore],
  templateUrl: "./home.html",
  styleUrls: ["./home.scss"],
})
export class Home implements OnInit {
  readonly users = inject(UserService);
  readonly reading = inject(ReadingStore);
  readonly duration = duration;
  readonly routes = APP_CONSTANTS.ROUTES;
  readonly finished = EReadingStatus.Finished;
  readonly cover = normalizeCoverUrl;
  private readonly router = inject(Router);
  searchQuery = "";

  ngOnInit() {
    this.reading.loadHome();
  }

  retry() {
    this.reading.error.set("");
    this.reading.loadHome();
  }

  progress(book: IBookDetails) {
    return Math.max(
      0,
      Math.min(
        100,
        Math.floor((100 * (book.readPages ?? 0)) / book.totalPages),
      ),
    );
  }

  async onScan(code: PublicationCode) {
    this.router.navigate([
      "/" + this.routes.search,
      await googleScanQuery(code),
    ]);
  }
  onSearch(): void {
    this.router.navigate([
      "/" + this.routes.search,
      { search: this.searchQuery },
    ]);
  }
}
