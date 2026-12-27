import { EBookView } from "../../core/enums/bookView.enum";
import { EReadingStatus } from "../../core/enums/readingStatus.enum";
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

import { TooltipModule } from "primeng/tooltip";

@Component({
  imports: [CommonModule, Book, TooltipModule],
  selector: "book-overview-item",
  styleUrl: "./bookOverviewItem.scss",
  templateUrl: "./bookOverviewItem.html",
})
export class BookPreviewComponent implements OnChanges {
  protected readonly views = EBookView;
  protected readonly statuses: Record<EReadingStatus, string> = {
    [EReadingStatus.Unread]: "Ungelesen",
    [EReadingStatus.Reading]: "Wird gelesen",
    [EReadingStatus.Paused]: "Pausiert",
    [EReadingStatus.Canceled]: "Abgebrochen",
  };

  @Input() public view = EBookView.Card;
  @Input() public bookData?: IBookDetails;
  @Output() public itemClick = new EventEmitter<string>();

  protected coverUrl?: string;
  protected cardText = "";

  private formatCardText(book?: IBookDetails): string {
    return [
      book?.title || "[Kein Titel]",
      book?.subtitle,
      book?.authors?.join(", "),
    ]
      .filter(Boolean)
      .join(" · ");
  }

  public ngOnChanges(changes: SimpleChanges<BookPreviewComponent>): void {
    if (changes.bookData) {
      this.cardText = this.formatCardText(this.bookData);
    }
    if (changes.bookData || changes.view) {
      const thumbnail = normalizeCoverUrl(this.bookData?.thumbnail);
      const small = normalizeCoverUrl(this.bookData?.smallThumbnail);
      this.coverUrl =
        this.view === EBookView.List
          ? (small ?? thumbnail)
          : (thumbnail ?? small);
    }
  }
}
