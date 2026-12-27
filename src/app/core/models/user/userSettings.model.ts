import { EBookView } from "../../enums/bookView.enum";
import { ETheme } from "../../enums/theme.enum";

export interface IUserSettings {
  bookView: EBookView;
  theme: ETheme;
}
