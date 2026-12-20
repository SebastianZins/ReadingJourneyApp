import { IUser } from "../../models/user/user.model";

export type TAuthResult =
	| { status: "authenticated"; user: IUser }
	| { status: "mfaRequired" }
	| { status: "unauthenticated" };
