import { Component, Input, OnChanges, SimpleChanges } from "@angular/core";
import { IBookData } from "../../../../core/models/book/bookData.model";
import { Book } from "@primeicons/angular/book";
import { CommonModule } from "@angular/common";

@Component({
  imports: [CommonModule, Book],
  selector: "book-search-preview",
  styleUrl: "./bookSearchPreview.scss",
  templateUrl: "./bookSearchPreview.html",
})
export class BookSearchPreview implements OnChanges {
  @Input() public bookData?: IBookData;

  protected coverUrl?: string;

  public ngOnChanges(changes: SimpleChanges<BookSearchPreview>): void {
    if (changes.bookData) {
      this.coverUrl = this.bookData?.thumbnail?.replace(
        /^http:\/\/books\.google\.com\//i,
        "https://books.google.com/",
      );
    }
  }
}
