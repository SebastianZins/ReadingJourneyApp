import { Injectable, signal } from "@angular/core";
import { IUser } from "../models/user/user.model";

@Injectable({ providedIn: "root" })
export class UserService {
	private readonly user = signal<IUser | null>(null);
	readonly currentUser = this.user.asReadonly();

	set(user: IUser | null) {
		this.user.set(user);
	}
}
