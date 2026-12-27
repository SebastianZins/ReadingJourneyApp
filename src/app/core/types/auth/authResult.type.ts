import { IUserSettings } from "../../models/user/userSettings.model";
import { IUser } from "../../models/user/user.model";

export type TAuthResult =
  | { status: "authenticated"; user: IUser; settings: IUserSettings }
  | { status: "mfaRequired" }
  | { status: "unauthenticated" };
