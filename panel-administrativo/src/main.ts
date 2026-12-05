import { bootstrapApplication } from "@angular/platform-browser";
import { registerLocaleData } from "@angular/common";
import localeEs from "@angular/common/locales/es-MX";
import { App } from "./app/app";
import { appConfig } from "./app/app.config";
import { cargarConfiguracion, CONFIGURACION } from "./app/api/configuracion";
registerLocaleData(localeEs);
async function iniciar(): Promise<void> {
  const configuracion = await cargarConfiguracion();
  await bootstrapApplication(App, {
    providers: [
      ...appConfig.providers,
      { provide: CONFIGURACION, useValue: configuracion },
    ],
  });
}
void iniciar().catch(() => {
  const raiz = document.querySelector("app-root");
  if (raiz) {
    const mensaje = document.createElement("p");
    mensaje.setAttribute("role", "alert");
    mensaje.textContent =
      "No se pudo iniciar el panel. Comprueba la configuración y recarga la página.";
    raiz.replaceChildren(mensaje);
  }
});
