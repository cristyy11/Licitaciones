# Monitor Ciudadano Jalisco

Plataforma ciudadana de consulta abierta que compara las compras públicas y licitaciones del gobierno de Jalisco contra precios reales de mercado y marca los posibles sobreprecios con un semáforo.

**CETI Plantel Colomos · Ingeniería en Desarrollo de Software · 5° P · Desarrollo Web II**
Profesor: Aldo Maciel Ruíz Arevalo
Equipo: Cristina Aldrete Plascencia (24310183) · Dana Sofia Rodriguez Rivas (24310117) · Luis Alejandro Puebla Aguilar (24310196)

## Stack
React 19 + Vite · Node.js + Express 5 · MongoDB Atlas + Mongoose 9 · JWT + bcryptjs · API abierta de Postor

## Requisitos
- Node.js 18 o superior (recomendado 20/22)
- Una cadena de conexión de MongoDB Atlas

## Instalación
```bash
# 1. Instala backend y frontend (el postinstall instala también /client)
npm install

# 2. Crea tu archivo .env a partir del ejemplo y pega tu MONGODB_URI
cp .env.example .env        # en Windows: copy .env.example .env
```
Variables mínimas del `.env`:
```
PORT=3001
MONGODB_URI=mongodb+srv://...
JWT_SECRET=una-frase-larga-y-secreta
```

## Ejecución
**Modo desarrollo** (API en 3001 + React en 5173 con recarga automática):
```bash
npm run dev
```
Abre http://localhost:5173 (portal) y http://localhost:5173/admin (panel).

**Modo producción** (Express sirve el React compilado en un solo puerto):
```bash
npm run build
npm start
```
Abre http://localhost:3001

**Datos de demostración (opcional):**
```bash
npm run seed            # carga 12 precios y 10 compras de ejemplo (origen "seed")
npm run seed -- --limpiar
```

## Administrador de prueba
Al arrancar, si no existe ningún administrador se crea uno automáticamente:

| Correo | Contraseña |
|---|---|
| admin@monitorjalisco.mx | Admin2026! |

Se pueden cambiar con `ADMIN_EMAIL` y `ADMIN_PASSWORD` en el `.env` (antes del primer arranque).

## Migración desde la versión 1
La versión anterior guardaba en `comprasPublicas` y `precioMercado`. Al iniciar, el servidor **copia** esos datos a las colecciones oficiales `compras_publicas` y `precio_mercado` (si están vacías), renombra `precioMercadoId` → `producto_referencia_id` y convierte a hash bcrypt cualquier contraseña en texto plano. Las colecciones originales no se borran. También puede ejecutarse a mano con `npm run migrar`.

## Estructura
```
Config/db.js                 conexión a MongoDB Atlas
src/Server.js                app Express (API + React compilado)
src/models/                  Usuario, CompraPublica, PrecioMercado
src/controllers/             lógica de cada recurso
src/routes/                  rutas REST
src/middlewares/             verificarToken, esAdmin, errores, limitador
src/services/                análisis de sobreprecio, Postor, importación
src/utils/csv.js             CSV con BOM UTF-8
src/scripts/                 bootstrap (admin + migración), seed, migrar
client/                      frontend React + Vite
data/                        archivos de ejemplo para importar (.csv / .json)
```

## Endpoints principales
| Método | Ruta | Acceso |
|---|---|---|
| POST | /api/auth/login | Público |
| POST | /api/auth/register | Público (rol usuario) |
| GET | /api/auth/perfil | Token |
| GET | /api/compras_publicas | Público |
| GET | /api/compras_publicas/:id/comparar | Público |
| GET | /api/compras_publicas/exportar/csv | Público |
| POST | /api/compras_publicas/:id/reportar | Público |
| POST/PUT/DELETE | /api/compras_publicas[/:id] | Admin |
| POST | /api/compras_publicas/importar-api | Admin |
| POST | /api/compras_publicas/importar-archivo | Admin |
| POST | /api/compras_publicas/sync | Admin |
| POST | /api/compras_publicas/revincular | Admin |
| DELETE | /api/compras_publicas/depurar | Admin |
| GET | /api/precios_mercado | Público |
| POST/PUT/DELETE | /api/precios_mercado[/:id] | Admin |
| GET/PUT/DELETE | /api/usuarios[/:id] | Admin |
| GET | /api/sistema/salud · /api/sistema/estado | Público · Admin |

Datos de licitaciones: [Postor](https://postor.com.mx) (ComprasMX y portales estatales), licencia CC BY 4.0.
