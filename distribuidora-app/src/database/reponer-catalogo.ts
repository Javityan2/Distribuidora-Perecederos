import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { InventarioService } from '../productos/dominio/inventario.service';
import type { InventarioRepository } from '../productos/dominio/inventario.repository';
import { INVENTARIO_REPOSITORY } from '../productos/productos.tokens';
import { planearReposicion } from './reposicion-catalogo';

async function reponer() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const repo = app.get<InventarioRepository>(INVENTARIO_REPOSITORY);
    const servicio = app.get(InventarioService);
    const total = await repo.enTransaccion(async () => {
      const ahora = new Date();
      const reservas = await repo.listarPedidosConReserva();
      let creados = 0;
      for (const producto of await repo.listarProductos()) {
        const lotes = await repo.listarLotesProducto(producto.id);
        for (const lote of planearReposicion(
          producto,
          lotes,
          reservas,
          ahora,
        )) {
          await servicio.registrarLote(lote);
          creados++;
        }
      }
      return creados;
    });
    console.log(
      `Reposición de demostración: ${total} lotes nuevos. Historial conservado.`,
    );
    console.log(
      'Los costos desconocidos permanecen sin registrar; no se estiman con el precio de venta.',
    );
  } finally {
    await app.close();
  }
}

void reponer().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'No se pudo reponer el catálogo',
  );
  process.exitCode = 1;
});
