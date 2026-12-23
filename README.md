# Coffee Algo Más

Aplicación web para consulta de precios, administración de productos y registro de ventas.

## Tecnología
- Vite + JavaScript
- Supabase (PostgreSQL)
- Vercel

## Variables de entorno
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (clave pública anon/publishable; nunca usar una secret key en el navegador)

## Desarrollo local
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Esquema esperado por la interfaz inicial
- `productos`: id, name, price, category, active
- `ventas`: id, total, medio_pago
- `detalle_ventas`: id, venta_id, producto_id, nombre_producto, cantidad, precio_unitario, subtotal

Las tablas y políticas RLS deben crearse antes de habilitar persistencia. El registro de ventas debe pasar a una función transaccional/RPC antes de producción para evitar ventas parciales.
