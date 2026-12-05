import { Injectable, inject, signal } from "@angular/core";
import { Router, NavigationStart } from "@angular/router";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { filter } from "rxjs";
@Injectable({ providedIn: "root" })
export class AvisosService {
  readonly mensaje = signal("");
  constructor() {
    inject(Router)
      .events.pipe(
        filter((evento) => evento instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.mensaje.set(""));
  }
}
