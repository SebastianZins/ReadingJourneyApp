import { BookSearchService } from "../services/bookSearch/bookSearch.service";
import { IBookDetails } from "../models/books/bookSearch/bookDetails.model";
import { ResolveFn, Router, RedirectCommand } from "@angular/router";
import { APP_CONSTANTS } from "../../app.constants";
import { inject } from "@angular/core";
import { map } from "rxjs";

export const bookDetailsResolver: ResolveFn<IBookDetails> = (route) => {
  const router = inject(Router);
  const redirectHome = () =>
    new RedirectCommand(router.createUrlTree(["/", APP_CONSTANTS.ROUTES.home]));
  const id = route.paramMap.get("id");
  if (!id) {
    return redirectHome();
  }
  return inject(BookSearchService)
    .getBookDetails(id)
    .pipe(map((details) => details ?? redirectHome()));
};
