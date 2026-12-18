export const ROUTES = {
  home: "home",
  login: "login",
  root: "",
  fallback: "**",
} as const;
export const API = {
  base: "/api/",
  check: "/api/auth/check",
  login: "/api/auth/login",
  verify: "/api/auth/mfa/verify",
  cancel: "/api/auth/mfa/cancel",
  logout: "/api/auth/logout",
  refresh: "/api/auth/refresh",
} as const;
export const AUTH_PATHS = new Set<string>(Object.values(API));
export const SETTINGS = {
  theme: "rj-theme",
  channel: "rj-session",
  lock: "rj-session-lock",
  timeout: 15000,
  mfa: /^\d{6}$/,
  xsrf: "RJ-XSRF-TOKEN",
  header: "X-RJ-XSRF-TOKEN",
} as const;
