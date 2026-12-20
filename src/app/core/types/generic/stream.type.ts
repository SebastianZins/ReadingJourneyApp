import { HttpEvent } from "@angular/common/http";
import { Observable } from "rxjs";

export type TStream = Observable<HttpEvent<unknown>>;
