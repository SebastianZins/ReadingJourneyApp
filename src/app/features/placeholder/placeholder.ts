import { Component, inject } from "@angular/core";
import { ActivatedRoute } from "@angular/router";

@Component({
  templateUrl: "./placeholder.html",
})
export class Placeholder {
  readonly data = inject(ActivatedRoute).snapshot.data;
}
