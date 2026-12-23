import { RedirectCommand, ResolveFn, Router } from "@angular/router";
import { BookSearchService } from "../services/bookSearch.service";
import { IBookData } from "../models/book/bookData.model";
import { APP_CONSTANTS } from "../../app.constants";
import { inject } from "@angular/core";
import { map } from "rxjs";

export const bookDetailsResolver: ResolveFn<IBookData> = (route) => {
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
