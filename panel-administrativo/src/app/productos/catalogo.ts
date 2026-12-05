export const CATEGORIAS = [
  "Carnes y pescados",
  "Lácteos y huevos",
  "Frutas y verduras",
  "Productos procesados y congelados",
];
export const IMAGENES = [
  { valor: "/imagenes/carnes-refrigeradas.png", nombre: "Exhibidor de carnes" },
  ...[
    ["bistec-res", "Bistec de res"],
    ["pechuga-pollo", "Pechuga de pollo"],
    ["chuleta-cerdo", "Chuleta de cerdo"],
    ["salmon-fresco", "Salmón fresco"],
    ["leche-entera", "Leche entera"],
    ["yogur-natural", "Yogur natural"],
    ["huevos-blancos", "Huevos"],
    ["tomate", "Tomate"],
    ["manzana-roja", "Manzana roja"],
    ["brocoli", "Brócoli"],
    ["pan-artesanal", "Pan artesanal"],
    ["helado-vainilla", "Helado de vainilla"],
    ["jugo-naranja", "Jugo de naranja"],
  ].map(([archivo, nombre]) => ({
    valor: "/imagenes/productos/" + archivo + ".jpg",
    nombre,
  })),
];
