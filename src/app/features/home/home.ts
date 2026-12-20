import { AuthService } from "../../core/services/auth/auth.service";
import { UserService } from "../../core/services/user.service";
import { Component, inject } from "@angular/core";
import { ButtonModule } from "primeng/button";

@Component({
  imports: [ButtonModule],
  templateUrl: "./home.html",
})
export class Home {
  readonly users = inject(UserService);
  readonly auth = inject(AuthService);
}
