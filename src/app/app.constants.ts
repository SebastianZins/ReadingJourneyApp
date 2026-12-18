import { API_PREFIX } from "./api-prefix";

export const ROUTES = {
  home: "home",
  library: "library",
  read: "read",
  statistics: "statistics",
  settings: "settings",
  login: "login",
  register: "register",
  root: "",
  fallback: "**",
} as const;
export const API_VERSION = "v1";
export const API_BASE = `${API_PREFIX}/${API_VERSION}/`;
export const API = {
  base: API_BASE,
  xsrf: API_BASE + "auth/xsrf",
  check: API_BASE + "auth/check",
  login: API_BASE + "auth/login",
  register: API_BASE + "auth/register",
  verify: API_BASE + "auth/mfa/verify",
  cancel: API_BASE + "auth/mfa/cancel",
  logout: API_BASE + "auth/logout",
  refresh: API_BASE + "auth/refresh",
} as const;
export const AUTH_PATHS = new Set<string>(Object.values(API));
export const SETTINGS = {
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
} as const;
