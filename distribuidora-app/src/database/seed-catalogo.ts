import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module';
import { ProductoOrmEntity } from '../productos/infraestructura/producto.orm-entity';
import { LoteOrmEntity } from '../productos/infraestructura/lote.orm-entity';

const carnes = 'Carnes y pescados';
const lacteos = 'Lácteos y huevos';
const frescos = 'Frutas y verduras';
const procesados = 'Productos procesados y congelados';

const catalogo: Pick<
  ProductoOrmEntity,
  | 'nombre'
  | 'categoria'
  | 'precioBase'
  | 'imagen'
  | 'presentacion'
  | 'unidadMedida'
>[] = [
  {
    nombre: 'Filete de salmón fresco',
    categoria: carnes,
    precioBase: '320.00',
    imagen: '/imagenes/productos/salmon-fresco.jpg',
    presentacion: 'Filete a granel',
    unidadMedida: 'kg',
  },
  {
    nombre: 'Bistec de res',
    categoria: carnes,
    precioBase: '220.00',
    imagen: '/imagenes/productos/bistec-res.jpg',
    presentacion: 'A granel',
    unidadMedida: 'kg',
  },
  {
    nombre: 'Pechuga de pollo',
    categoria: carnes,
    precioBase: '145.00',
    imagen: '/imagenes/productos/pechuga-pollo.jpg',
    presentacion: 'A granel',
    unidadMedida: 'kg',
  },
  {
    nombre: 'Chuleta de cerdo',
    categoria: carnes,
    precioBase: '155.00',
    imagen: '/imagenes/productos/chuleta-cerdo.jpg',
    presentacion: 'A granel',
    unidadMedida: 'kg',
  },
  {
    nombre: 'Leche entera',
    categoria: lacteos,
    precioBase: '28.00',
    imagen: '/imagenes/productos/leche-entera.jpg',
    presentacion: 'Botella de 1 L',
    unidadMedida: 'pieza',
  },
  {
    nombre: 'Yogur natural',
    categoria: lacteos,
    precioBase: '60.00',
    imagen: '/imagenes/productos/yogur-natural.jpg',
    presentacion: 'Envase de 1 kg',
    unidadMedida: 'pieza',
  },
  {
    nombre: 'Huevos blancos',
    categoria: lacteos,
    precioBase: '48.00',
    imagen: '/imagenes/productos/huevos-blancos.jpg',
    presentacion: 'Caja de 12 piezas',
    unidadMedida: 'caja',
  },
  {
    nombre: 'Tomate',
    categoria: frescos,
    precioBase: '32.00',
    imagen: '/imagenes/productos/tomate.jpg',
    presentacion: 'Fresco a granel',
    unidadMedida: 'kg',
  },
  {
    nombre: 'Manzana roja',
    categoria: frescos,
    precioBase: '55.00',
    imagen: '/imagenes/productos/manzana-roja.jpg',
    presentacion: 'Fresca a granel',
    unidadMedida: 'kg',
  },
  {
    nombre: 'Brócoli',
    categoria: frescos,
    precioBase: '45.00',
    imagen: '/imagenes/productos/brocoli.jpg',
    presentacion: 'Fresco a granel',
    unidadMedida: 'kg',
  },
  {
    nombre: 'Pan artesanal rebanado',
    categoria: procesados,
    precioBase: '48.00',
    imagen: '/imagenes/productos/pan-artesanal.jpg',
    presentacion: 'Bolsa de 500 g',
    unidadMedida: 'pieza',
  },
  {
    nombre: 'Helado de vainilla',
    categoria: procesados,
    precioBase: '95.00',
    imagen: '/imagenes/productos/helado-vainilla.jpg',
    presentacion: 'Bote de 1 L',
    unidadMedida: 'pieza',
  },
  {
    nombre: 'Jugo de naranja',
    categoria: procesados,
    precioBase: '40.00',
    imagen: '/imagenes/productos/jugo-naranja.jpg',
    presentacion: 'Botella de 1 L',
    unidadMedida: 'pieza',
  },
];

async function prepararCatalogo() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    await app.get(DataSource).transaction('SERIALIZABLE', async (manager) => {
      const productos = manager.getRepository(ProductoOrmEntity);
      const lotes = manager.getRepository(LoteOrmEntity);
      const ahora = new Date();
      const dia = 86400000;

      // Clasifica los productos históricos conservando sus precios y saldos.
      for (const nombre of ['Carne de res', 'Res de demostración']) {
        const producto = await productos.findOneBy({ nombre });
        if (producto) {
          await productos.save({
            ...producto,
            categoria: carnes,
            imagen: producto.imagen ?? '/imagenes/carnes-refrigeradas.png',
          });
        }
      }

      for (const datos of catalogo) {
        let producto = await productos.findOneBy({ nombre: datos.nombre });
        if (!producto) {
          producto = await productos.save(
            productos.create({
              ...datos,
              stockMinimo: '3.000',
            }),
          );
        } else if (producto.categoria !== datos.categoria || !producto.imagen) {
          producto = await productos.save({
            ...producto,
            categoria: datos.categoria,
            imagen: producto.imagen ?? datos.imagen,
          });
        }
        for (const dias of [7, 14]) {
          const proveedor = `CATALOGO-SALO-${dias}`;
          const existe = await lotes.existsBy({
            productoId: producto.id,
            proveedor,
          });
          if (!existe) {
            await lotes.save(
              lotes.create({
                productoId: producto.id,
                proveedor,
                cantidadDisponible: '10.000',
                fechaIngreso: ahora,
                fechaCaducidad: new Date(ahora.getTime() + dias * dia),
              }),
            );
          }
        }
      }
    });
    console.log(
      'Catálogo SALO disponible en cuatro categorías. Los precios y lotes son datos de ejemplo.',
    );
  } finally {
    await app.close();
  }
}

void prepararCatalogo().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'No se pudo preparar el catálogo',
  );
  process.exitCode = 1;
});
