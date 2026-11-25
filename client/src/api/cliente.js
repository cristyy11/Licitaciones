/**
 * Cliente HTTP único para hablar con la API REST de Express.
 * - Agrega automáticamente "Authorization: Bearer <token>" si hay sesión.
 * - Si el servidor responde 401, dispara el evento "sesion-expirada" para cerrar sesión.
 */
const CLAVE_TOKEN = 'mc_token';

export const tokenGuardado = {
  leer: () => { try { return localStorage.getItem(CLAVE_TOKEN); } catch { return null; } },
  guardar: (t) => { try { localStorage.setItem(CLAVE_TOKEN, t); } catch { /* sin almacenamiento */ } },
  borrar: () => { try { localStorage.removeItem(CLAVE_TOKEN); } catch { /* sin almacenamiento */ } }
};

export class ErrorAPI extends Error {
  constructor(mensaje, status, datos) {
    super(mensaje);
    this.status = status;
    this.datos = datos;
  }
}

export async function api(ruta, { metodo = 'GET', cuerpo, archivo, ...resto } = {}) {
  const headers = { ...(resto.headers || {}) };
  const token = tokenGuardado.leer();
  if (token) headers.Authorization = `Bearer ${token}`;

  let body;
  if (archivo) {
    body = new FormData();
    body.append('archivo', archivo);
  } else if (cuerpo !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(cuerpo);
  }

  let res;
  try {
    res = await fetch(`/api${ruta}`, { method: metodo, headers, body });
  } catch {
    throw new ErrorAPI('No hay conexión con el servidor. ¿Está encendido el backend?', 0);
  }
  const datos = await res.json().catch(() => ({}));
  if (res.status === 401 && token) window.dispatchEvent(new Event('sesion-expirada'));
  if (!res.ok) {
    const detalle = Array.isArray(datos.detalles) ? `: ${datos.detalles.join(', ')}` : '';
    throw new ErrorAPI((datos.mensaje || `Error HTTP ${res.status}`) + detalle, res.status, datos);
  }
  return datos;
}

/** Arma la query string ignorando filtros vacíos. */
export function query(filtros = {}) {
  const qs = new URLSearchParams();
  Object.entries(filtros).forEach(([k, v]) => { if (v !== '' && v !== null && v !== undefined) qs.set(k, v); });
  const s = qs.toString();
  return s ? `?${s}` : '';
}

export const urlCSV = (filtros) => `/api/compras_publicas/exportar/csv${query(filtros)}`;
