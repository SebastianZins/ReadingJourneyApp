import {
  SimpleChanges,
  Component,
  OnChanges,
  inject,
  Input,
} from "@angular/core";
import { IBookData } from "../../../../core/models/book/bookData.model";
import { APP_CONSTANTS } from "../../../../app.constants";
import { Book } from "@primeicons/angular/book";
import { CommonModule } from "@angular/common";
import { Router } from "@angular/router";

@Component({
  imports: [CommonModule, Book],
  selector: "book-search-preview",
  styleUrl: "./bookSearchPreview.scss",
  templateUrl: "./bookSearchPreview.html",
})
export class BookSearchPreview implements OnChanges {
  @Input() public bookData?: IBookData;

  protected coverUrl?: string;

  private _router = inject(Router);

  public ngOnChanges(changes: SimpleChanges<BookSearchPreview>): void {
    if (changes.bookData) {
      this.coverUrl = this.bookData?.thumbnail?.replace(
        /^http:\/\/books\.google\.com\//i,
        "https://books.google.com/",
      );
    }
  }

  public showDetails(): void {
    console.log("asd");
    this._router.navigate([
      APP_CONSTANTS.ROUTES.bookDetails,
      { id: this.bookData!.id },
    ]);
  }
}
