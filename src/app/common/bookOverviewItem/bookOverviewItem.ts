import { IBookDetails } from "../../core/models/books/bookSearch/bookDetails.model";
import {
  SimpleChanges,
  EventEmitter,
  Component,
  OnChanges,
  Output,
  Input,
} from "@angular/core";
import { normalizeCoverUrl } from "../../core/helper/normalizeCoverUrl.helper";
import { Book } from "@primeicons/angular/book";
import { CommonModule } from "@angular/common";

@Component({
  imports: [CommonModule, Book],
  selector: "book-overview-item",
  styleUrl: "./bookOverviewItem.scss",
  templateUrl: "./bookOverviewItem.html",
})
export class BookPreviewComponent implements OnChanges {
  @Input() public bookData?: IBookDetails;
  @Output() public itemClick = new EventEmitter<string>();

  protected coverUrl?: string;

  public ngOnChanges(changes: SimpleChanges<BookPreviewComponent>): void {
    if (changes.bookData) {
      this.coverUrl = normalizeCoverUrl(this.bookData?.thumbnail);
    }
  }
}
