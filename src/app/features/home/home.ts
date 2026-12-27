import { UserService } from "../../core/services/user/user.service";
import { Search } from "@primeicons/angular/search";
import { APP_CONSTANTS } from "../../app.constants";
import { Component, inject } from "@angular/core";
import { ButtonModule } from "primeng/button";
import { InputText } from "primeng/inputtext";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";

@Component({
  imports: [ButtonModule, InputText, FormsModule, Search],
  templateUrl: "./home.html",
  styleUrls: ["./home.scss"],
})
export class Home {
  readonly users = inject(UserService);
  private readonly _router = inject(Router);

  public searchQuery: string = "";

  public onSearch(): void {
    this._router.navigate([
      "/" + APP_CONSTANTS.ROUTES.search,
      { search: this.searchQuery },
    ]);
  }
}
