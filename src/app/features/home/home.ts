import { AuthService } from "../../core/services/auth/auth.service";
import { UserService } from "../../core/services/user.service";
import { Component, inject } from "@angular/core";
import { ButtonModule } from "primeng/button";
import { InputText } from "primeng/inputtext";
import { FormsModule } from "@angular/forms";
import { Search } from "@primeicons/angular/search";

@Component({
  imports: [ButtonModule, InputText, FormsModule, Search],
  templateUrl: "./home.html",
  styleUrls: ["./home.scss"],
})
export class Home {
  readonly users = inject(UserService);
  readonly auth = inject(AuthService);

  public searchQuery: string = "";

  public onSearch(): void {
    console.log("Search query:", this.searchQuery);
  }
}
