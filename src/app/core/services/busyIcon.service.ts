import { computed, Injectable, signal } from "@angular/core";
import { defer, finalize, Observable } from "rxjs";

@Injectable({ providedIn: "root" })
export class BusyIconService {
  private readonly pending = signal(0);
  readonly isBusy = computed(() => this.pending() > 0);

  track<T>(source: Observable<T>): Observable<T> {
    return defer(() => {
      this.pending.update((count) => count + 1);
      return source.pipe(
        finalize(() => this.pending.update((count) => count - 1)),
      );
    });
  }
}
