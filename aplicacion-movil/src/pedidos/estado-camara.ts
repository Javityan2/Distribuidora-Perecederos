import type { PermissionResponse } from 'expo';

export type EstadoCamara = 'comprobando' | 'permiso' | 'denegado' | 'no-disponible' | 'fallo' | 'vista';
export interface RevisionCamara {
  estado: EstadoCamara;
  permiso: PermissionResponse | null;
}

/** isAvailableAsync pertenece a web; el montaje nativo informa sus propios fallos. */
export async function revisarCamara(
  plataforma: string,
  obtenerPermiso: () => Promise<PermissionResponse>,
  disponibleWeb: () => Promise<boolean>,
): Promise<RevisionCamara> {
  try {
    const permiso = await obtenerPermiso();
    if (!permiso.granted) {
      return { permiso, estado: permiso.status === 'denied' ? 'denegado' : 'permiso' };
    }
    if (plataforma === 'web' && !await disponibleWeb()) {
      return { permiso, estado: 'no-disponible' };
    }
    return { permiso, estado: 'vista' };
  } catch {
    return { permiso: null, estado: 'fallo' };
  }
}

/** Solo la revisión más reciente puede publicar un resultado o un error nativo. */
export class RevisionActual {
  private numero = 0;

  iniciar(): number { return ++this.numero; }
  cancelar(): void { this.numero += 1; }
  vigente(numero: number): boolean { return numero === this.numero; }
}
