import { APP_CONSTANTS } from "../../app.constants";

export function validNfcId(id: string | null): id is string {
  return !!id && /^G::[A-Za-z0-9_-]{1,128}$/.test(id);
}

export function nfcLink(id: string) {
  return new URL(
    APP_CONSTANTS.ROUTES.nfc + "/" + encodeURIComponent(id),
    document.baseURI,
  ).href;
}

// Navigation info is transient. Reloading the details URL must never toggle a session.
export class NfcVisit {
  constructor(readonly bookId: string) {}
}
