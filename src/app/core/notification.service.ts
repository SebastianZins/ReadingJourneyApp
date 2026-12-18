import { inject, Injectable } from "@angular/core";
import { MessageService } from "primeng/api";
@Injectable({ providedIn: "root" })
export class NotificationService {
  private readonly messages = inject(MessageService);
  error(detail: string) {
    this.messages.add({ severity: "error", summary: "ReadingJourney", detail });
  }
}
