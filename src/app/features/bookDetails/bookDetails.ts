import { IBookData } from "../../core/models/book/bookData.model";
import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { APP_CONSTANTS } from "../../app.constants";

@Component({
  imports: [],
  selector: "book-details",
  styleUrl: "./bookDetails.scss",
  templateUrl: "./bookDetails.html",
})
export class BookDetails implements OnInit {
  public bookData?: IBookData;

  protected coverUrl?: string;

  public ngOnInit(): void {
    const router = inject(Router);
    const activatedRoute = inject(ActivatedRoute);

    activatedRoute.data.subscribe((data) => {
      if (!data.bookData) {
        router.navigate(["/" + APP_CONSTANTS.ROUTES.home]);
      } else {
        this.bookData = data.bookData;
        if (this.bookData) {
          this.coverUrl = this.bookData?.thumbnail?.replace(
            /^http:\/\/books\.google\.com\//i,
            "https://books.google.com/",
          );
        }
      }
    });
  }
}
