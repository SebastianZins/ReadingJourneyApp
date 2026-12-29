import { environment } from "../environments/environment";

export class APP_CONSTANTS {
  public static readonly API_PREFIX = `${environment.apiOrigin}${environment.apiPath}`;

  public static readonly ROUTES = {
    home: "home",
    bookDetails: "bookDetails",
    nfc: "nfc",
    library: "library",
    read: "read",
    statistics: "statistics",
    search: "search",
    settings: "settings",
    login: "login",
    register: "register",
    root: "",
    fallback: "**",
  };

  public static readonly API_VERSION = "v1";

  public static readonly API_BASE = `${this.API_PREFIX}/${this.API_VERSION}/`;

  public static readonly API = {
    base: this.API_BASE,
    userSettings: this.API_BASE + "users/me/settings",
    xsrf: this.API_BASE + "auth/xsrf",
    check: this.API_BASE + "auth/check",
    login: this.API_BASE + "auth/login",
    register: this.API_BASE + "auth/register",
    verify: this.API_BASE + "auth/mfa/verify",
    prepareMfa: this.API_BASE + "auth/mfa/prepare",
    configureMfa: this.API_BASE + "auth/mfa/configure",
    cancel: this.API_BASE + "auth/mfa/cancel",
    logout: this.API_BASE + "auth/logout",
    refresh: this.API_BASE + "auth/refresh",
    search: this.API_BASE + "search/search",
    details: this.API_BASE + "search/details",
    library: {
      getLibraryItems: this.API_BASE + "library/books",
      getLibraryItem: this.API_BASE + "library/book",
      addToLibrary: this.API_BASE + "library/book",
      removeFromLibrary: this.API_BASE + "library/remove",
      hideFromLibrary: this.API_BASE + "library/hide",
      showInLibrary: this.API_BASE + "library/show",
      updateComment: this.API_BASE + "library/comment",
      updateRating: this.API_BASE + "library/rating",
    },
    readingSession: this.API_BASE + "readingSession",
  };

  public static readonly AUTH_PATHS = new Set<string>([
    this.API.xsrf,
    this.API.check,
    this.API.login,
    this.API.register,
    this.API.verify,
    this.API.cancel,
    this.API.logout,
    this.API.refresh,
  ]);

  public static readonly SETTINGS = {
    theme: "rj-theme",
    channel: "rj-session",
    lock: "rj-session-lock",
    timeout: 15000,
    mfa: /^\d{6}$/,
    registration: {
      nameMax: 80,
      passwordMin: 15,
      passwordMax: 256,
      nonBlank: /\S/,
    },
    xsrf: "RJ-XSRF-TOKEN",
    header: "X-RJ-XSRF-TOKEN",
  };

  public static readonly LANGUAGES: { code: string; label: string }[] = [
    { code: "en", label: "English" },
    { code: "de", label: "Deutsch" },
  ];

  public static readonly PUBLICATION_TYPES: Partial<Record<string, string>> = {
    BOOK: "Buch",
    MAGAZINE: "Zeitschrift",
  };

  public static readonly MATURITY_RATINGS: Partial<Record<string, string>> = {
    NOT_MATURE: "Nicht als Erwachseneninhalt eingestuft",
    MATURE: "Für Erwachsene",
  };
}
