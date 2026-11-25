/**
 * Integración con la API pública de Postor (https://postor.com.mx/api-docs)
 * - Sin API Key, solo lectura, límite de 600 peticiones/min por IP.
 * - Datos bajo licencia CC BY 4.0: se guarda la URL de la ficha (fuente_url) para citar.
 *
 * Endpoints usados:
 *   GET /estatales?q=<texto>&state=14&page=1   -> licitaciones estatales (Jalisco = 14, ID de Postor)
 *   GET /licitaciones?q=<texto>                -> procedimientos federales de ComprasMX
 */
const fs = require('fs/promises');
const path = require('path');

const BASE_URL = process.env.POSTOR_BASE_URL || 'https://api.postor.com.mx/api/open/v1';
const TIMEOUT_MS = Number(process.env.POSTOR_TIMEOUT_MS) || 12000;
const ESTADO_JALISCO = 14;
const CACHE_DIR = path.join(__dirname, '../../data/cache_postor');

async function obtenerJSON(url) {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controlador.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'MonitorCiudadanoJalisco/2.0 (proyecto escolar CETI)' }
    });
    if (res.status === 429) throw new Error('Postor respondió 429 (demasiadas peticiones). Intenta en un minuto.');
    if (!res.ok) throw new Error(`Postor respondió HTTP ${res.status}`);
    const json = await res.json();
    if (json && json.success === false) throw new Error('Postor devolvió success=false');
    return json;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error(`La API de Postor tardó más de ${TIMEOUT_MS / 1000}s en responder`);
    if (err.message === 'fetch failed') throw new Error('No se pudo conectar con la API de Postor (revisa tu conexión a internet)');
    throw err;
  } finally {
    clearTimeout(temporizador);
  }
}

// ---- Normalización de estatus de Postor al catálogo del sistema ----
function mapearEstado(status = '') {
  const s = String(status).toLowerCase();
  if (s.includes('adjudic') || s.includes('fallo')) return 'Adjudicado';
  if (s.includes('cancel')) return 'Cancelado';
  if (s.includes('desiert')) return 'Desierto';
  if (s.includes('conclu') || s.includes('cerrad') || s.includes('finaliz')) return 'Concluido';
  if (s.includes('seguimiento') || s.includes('evalua') || s.includes('apertura')) return 'En Evaluación';
  return 'Vigente';
}

const aNumero = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** Licitación estatal (colección "estatales") -> esquema compras_publicas */
function mapearEstatal(item) {
  const monto = aNumero(item.amount);
  return {
    id_externo: `postor-estatal:${item.id}`,
    folio: item.procedureNumber || null,
    titulo_licitacion: (item.title || 'Licitación sin título').slice(0, 400),
    dependencia: item.buyerName || 'Dependencia no especificada',
    descripcion_bienes: (item.description && item.description !== item.title ? item.description : item.procurementType || '').slice(0, 1000),
    presupuesto_base: monto,
    monto_adjudicado: monto,
    estado: mapearEstado(item.status),
    fecha_publicacion: item.publishedAt ? new Date(item.publishedAt) : new Date(),
    tipo_procedimiento: item.method || null,
    fuente_url: item.html_url || item.sourceUrl || null,
    origen: 'api_postor'
  };
}

/** Procedimiento federal de ComprasMX ("licitaciones") -> esquema compras_publicas */
function mapearFederal(item) {
  const monto = aNumero(item.monto ?? item.importe ?? item.amount);
  return {
    id_externo: `postor-federal:${item.id || item.numero_procedimiento}`,
    folio: item.numero_procedimiento || null,
    titulo_licitacion: (item.nombre_procedimiento || 'Procedimiento sin título').slice(0, 400),
    dependencia: item.dependencia || 'Dependencia no especificada',
    descripcion_bienes: item.tipo_procedimiento || '',
    presupuesto_base: monto,
    monto_adjudicado: monto,
    estado: mapearEstado(item.estatus || item.status),
    fecha_publicacion: item.fecha_publicacion ? new Date(item.fecha_publicacion) : new Date(),
    tipo_procedimiento: item.tipo_procedimiento || null,
    fuente_url: item.postor_url || item.fuente || null,
    origen: 'api_postor'
  };
}

function nombreCache(fuente, palabra) {
  const limpio = String(palabra || 'todo').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'todo';
  return path.join(CACHE_DIR, `${fuente}_${limpio}.json`);
}

async function guardarCache(archivo, datos) {
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(archivo, JSON.stringify({ guardado: new Date().toISOString(), datos }));
  } catch (e) {
    console.warn('[postor] No se pudo escribir la caché:', e.message);
  }
}

async function leerCache(archivo) {
  try {
    return JSON.parse(await fs.readFile(archivo, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Consulta Postor y devuelve registros ya mapeados al esquema.
 * Respaldo (fallback): si la API falla o tarda, se reutiliza la última respuesta exitosa guardada en caché.
 *
 * @param {object} opciones { palabra, fuente: 'estatales'|'federales'|'ambas', paginas, soloJalisco }
 */
async function consultarPostor({ palabra = '', fuente = 'estatales', paginas = 1, soloJalisco = true } = {}) {
  const resultado = { registros: [], avisos: [], fuentes_consultadas: [], uso_respaldo: false };
  const maxPaginas = Math.min(Math.max(Number(paginas) || 1, 1), 5);

  const tareas = [];
  if (fuente === 'estatales' || fuente === 'ambas') {
    tareas.push({
      nombre: 'estatales',
      ejecutar: async () => {
        const registros = [];
        for (let page = 1; page <= maxPaginas; page++) {
          const qs = new URLSearchParams({ page: String(page) });
          if (palabra) qs.set('q', palabra);
          if (soloJalisco) qs.set('state', String(ESTADO_JALISCO));
          const json = await obtenerJSON(`${BASE_URL}/estatales?${qs}`);
          const datos = Array.isArray(json.data) ? json.data : [];
          registros.push(...datos.map(mapearEstatal));
          if (datos.length < (json.pageSize || 30)) break;
        }
        return registros;
      }
    });
  }
  if (fuente === 'federales' || fuente === 'ambas') {
    tareas.push({
      nombre: 'federales',
      ejecutar: async () => {
        const registros = [];
        let cursor = null;
        for (let i = 0; i < maxPaginas; i++) {
          const qs = new URLSearchParams();
          if (palabra) qs.set('q', palabra);
          if (cursor) qs.set('cursor', cursor);
          const json = await obtenerJSON(`${BASE_URL}/licitaciones?${qs}`);
          let datos = Array.isArray(json.data) ? json.data : [];
          if (soloJalisco) datos = datos.filter((d) => !d.state_id || Number(d.state_id) === ESTADO_JALISCO);
          registros.push(...datos.map(mapearFederal));
          cursor = json.page_info && json.page_info.has_more ? json.page_info.next_cursor : null;
          if (!cursor) break;
        }
        return registros;
      }
    });
  }

  for (const tarea of tareas) {
    const archivo = nombreCache(tarea.nombre, palabra);
    try {
      const registros = await tarea.ejecutar();
      resultado.registros.push(...registros);
      resultado.fuentes_consultadas.push(`${tarea.nombre} (en línea)`);
      await guardarCache(archivo, registros);
    } catch (err) {
      const cache = await leerCache(archivo);
      if (cache && Array.isArray(cache.datos)) {
        resultado.registros.push(...cache.datos.map((r) => ({ ...r, fecha_publicacion: new Date(r.fecha_publicacion) })));
        resultado.uso_respaldo = true;
        resultado.fuentes_consultadas.push(`${tarea.nombre} (respaldo del ${cache.guardado.slice(0, 10)})`);
        resultado.avisos.push(`${err.message}. Se usó la última respuesta guardada como respaldo.`);
      } else {
        resultado.avisos.push(`${err.message}. No hay respaldo guardado para "${palabra || 'todo'}" en ${tarea.nombre}.`);
      }
    }
  }

  const sinMonto = resultado.registros.filter((r) => !r.monto_adjudicado).length;
  if (sinMonto) {
    resultado.avisos.push(
      `${sinMonto} registro(s) llegaron sin monto (Postor aún no publica el importe). Se guardan como "monto pendiente" y pueden completarse desde el panel.`
    );
  }
  return resultado;
}

module.exports = { consultarPostor, mapearEstatal, mapearFederal, mapearEstado, ESTADO_JALISCO, BASE_URL };
