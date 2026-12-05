import type { Routes } from "@angular/router";
import { Entrar } from "./sesion/entrar";
import { Estructura } from "./comun/estructura";
import { sesionGuard } from "./sesion/sesion.guard";
import { cambiosGuard } from "./comun/formulario-con-cambios";
export const rutas: Routes = [
  { path: "entrar", component: Entrar, title: "Acceso del personal | SALO" },
  {
    path: "",
    component: Estructura,
    canActivate: [sesionGuard],
    canActivateChild: [sesionGuard],
    children: [
      { path: "", pathMatch: "full", redirectTo: "tablero" },
      {
        path: "tablero",
        title: "Resumen del almacén | SALO",
        loadComponent: () => import("./tablero/tablero").then((m) => m.Tablero),
      },
      {
        path: "productos",
        title: "Productos | SALO",
        loadComponent: () =>
          import("./productos/listado-productos").then(
            (m) => m.ListadoProductos,
          ),
      },
      {
        path: "productos/nuevo",
        title: "Nuevo producto | SALO",
        data: { roles: ["administrador"], nuevo: true },
        canDeactivate: [cambiosGuard],
        loadComponent: () =>
          import("./productos/formulario-producto").then(
            (m) => m.FormularioProducto,
          ),
      },
      {
        path: "productos/:id/editar",
        title: "Editar producto | SALO",
        data: { roles: ["administrador"] },
        canDeactivate: [cambiosGuard],
        loadComponent: () =>
          import("./productos/formulario-producto").then(
            (m) => m.FormularioProducto,
          ),
      },
      {
        path: "productos/:id",
        title: "Detalle del producto | SALO",
        loadComponent: () =>
          import("./productos/detalle-producto").then((m) => m.DetalleProducto),
      },
      {
        path: "lotes",
        title: "Lotes y caducidades | SALO",
        loadComponent: () =>
          import("./lotes/listado-lotes").then((m) => m.ListadoLotes),
      },
      {
        path: "lotes/nuevo",
        title: "Registrar lote | SALO",
        canDeactivate: [cambiosGuard],
        loadComponent: () =>
          import("./lotes/formulario-lote").then((m) => m.FormularioLote),
      },
      {
        path: "lotes/:id",
        title: "Detalle del lote | SALO",
        loadComponent: () =>
          import("./lotes/detalle-lote").then((m) => m.DetalleLote),
      },
      {
        path: "mermas",
        title: "Mermas | SALO",
        loadComponent: () =>
          import("./mermas/listado-mermas").then((m) => m.ListadoMermas),
      },
      {
        path: "mermas/nueva",
        title: "Registrar merma | SALO",
        canDeactivate: [cambiosGuard],
        loadComponent: () =>
          import("./mermas/formulario-merma").then((m) => m.FormularioMerma),
      },
      {
        path: "mermas/:id",
        title: "Detalle de merma | SALO",
        loadComponent: () =>
          import("./mermas/detalle-merma").then((m) => m.DetalleMerma),
      },
      {
        path: "pedidos",
        title: "Pedidos | SALO",
        loadComponent: () =>
          import("./pedidos/listado-pedidos").then((m) => m.ListadoPedidos),
      },
      {
        path: "pedidos/:id",
        title: "Detalle de pedido | SALO",
        canDeactivate: [cambiosGuard],
        loadComponent: () =>
          import("./pedidos/detalle-pedido").then((m) => m.DetallePedido),
      },
      {
        path: "**",
        title: "Página no encontrada | SALO",
        loadComponent: () =>
          import("./comun/no-encontrado").then((m) => m.NoEncontrado),
      },
    ],
  },
];
