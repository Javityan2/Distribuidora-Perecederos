import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LineaPedido } from '../api/contrato';

interface Borrador {
  lineas: LineaPedido[];
  cambiar: (productoId: number, cantidad: number) => void;
  reemplazar: (lineas: LineaPedido[]) => void;
}

export const useBorrador = create<Borrador>()(persist((set) => ({
  lineas: [],
  cambiar: (productoId, cantidad) => set(({ lineas }) => ({
    lineas: cantidad <= 0
      ? lineas.filter((linea) => linea.productoId !== productoId)
      : lineas.some((linea) => linea.productoId === productoId)
        ? lineas.map((linea) => linea.productoId === productoId ? { ...linea, cantidad } : linea)
        : [...lineas, { productoId, cantidad }],
  })),
  reemplazar: (lineas) => set({ lineas }),
}), { name: 'distribuidora.pedido' }));
