import { Injectable, signal } from "@angular/core";
export interface User {
  id: string;
  name: string;
  mail: string;
  mfaActive: boolean;
}
@Injectable({ providedIn: "root" })
export class UserService {
  private readonly user = signal<User | null>(null);
  readonly currentUser = this.user.asReadonly();
  set(user: User | null) {
    this.user.set(user);
  }
}
