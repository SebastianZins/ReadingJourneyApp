import { IUser } from "../../models/user/user.model";
import { Injectable, signal } from "@angular/core";

@Injectable({ providedIn: "root" })
export class UserService {
  private readonly user = signal<IUser | null>(null);
  readonly currentUser = this.user.asReadonly();

  set(user: IUser | null) {
    this.user.set(user);
  }
}
