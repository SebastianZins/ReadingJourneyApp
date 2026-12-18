import { Component, inject } from "@angular/core";
import { ButtonModule } from "primeng/button";
import { AuthService } from "../core/auth.service";
import { UserService } from "../core/user.service";
@Component({
  imports: [ButtonModule],
  template: `<section>
    <small>MEINE LESE­REISE TEST</small>
    <h1>Hallo, {{ users.currentUser()?.name }}!</h1>
    <p>Hier entsteht deine persönliche Bibliothek.</p>
    <button pButton (click)="auth.logout()">Abmelden</button>
  </section>`,
})
export class Home {
  readonly users = inject(UserService);
  readonly auth = inject(AuthService);
}
