const clave = 'distribuidora.credencial';
export const sesionCaducada = 'distribuidora:sesion-caducada';

export function leerCredencial() {
  return sessionStorage.getItem(clave) ?? undefined;
}

export function guardarCredencial(token: string) {
  sessionStorage.setItem(clave, token);
}

export function borrarCredencial() {
  sessionStorage.removeItem(clave);
}

export function caducarSesion(token: string) {
  if (leerCredencial() !== token) return;
  borrarCredencial();
  window.dispatchEvent(new Event(sesionCaducada));
}
