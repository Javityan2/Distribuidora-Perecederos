import { Component, EventEmitter, Input, Output } from "@angular/core";
@Component({ selector: "app-paginacion", templateUrl: "./paginacion.html" })
export class Paginacion {
  @Input() pagina = 1;
  @Input() total = 0;
  @Input() tamano = 10;
  @Output() cambiar = new EventEmitter<number>();
  get paginas() {
    return Math.max(1, Math.ceil(this.total / this.tamano));
  }
  get desde() {
    return this.total ? (this.pagina - 1) * this.tamano + 1 : 0;
  }
  get hasta() {
    return Math.min(this.pagina * this.tamano, this.total);
  }
}
