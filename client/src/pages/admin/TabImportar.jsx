import { useState } from 'react';
import { api } from '../../api/cliente.js';
import { useToast } from '../../context/ToastContext.jsx';
import Icono from '../../components/Icono.jsx';

function Resultado({ r }) {
  if (!r) return null;
  return (
    <div className={`resultado ${r.error ? 'resultado-error' : ''}`}>
      <p className="resultado-titulo">{r.mensaje}</p>
      {!r.error && (
        <ul className="mono resultado-lista">
          <li>recibidos: {r.recibidos}</li>
          <li>insertados: <span className="verde">{r.insertados}</span></li>
          <li>duplicados/actualizados: {r.duplicados}</li>
          <li>inválidos: {r.invalidos}</li>
          {r.vinculos && <li>vinculados a precio de mercado: {r.vinculos.vinculadas}</li>}
        </ul>
      )}
      {r.fuentes && <p className="tenue">Fuentes: {r.fuentes.join(' · ')}</p>}
      {r.avisos?.map((a, i) => <p key={i} className="ambar">⚠ {a}</p>)}
      {r.errores?.length > 0 && <details><summary>Ver errores</summary>{r.errores.map((e, i) => <p key={i} className="mono tenue">{e}</p>)}</details>}
      {r.sugerencia && <p className="tenue">{r.sugerencia}</p>}
      {r.atribucion && <p className="mono tenue">{r.atribucion}</p>}
    </div>
  );
}

/** Importación desde la API pública de Postor y carga masiva por archivo */
export default function TabImportar() {
  const avisar = useToast();
  const [palabra, setPalabra] = useState('');
  const [fuente, setFuente] = useState('estatales');
  const [paginas, setPaginas] = useState(1);
  const [soloJalisco, setSoloJalisco] = useState(true);
  const [cargandoAPI, setCargandoAPI] = useState(false);
  const [resAPI, setResAPI] = useState(null);

  const [archivo, setArchivo] = useState(null);
  const [cargandoArchivo, setCargandoArchivo] = useState(false);
  const [resArchivo, setResArchivo] = useState(null);

  const importarAPI = async (e) => {
    e.preventDefault();
    setCargandoAPI(true);
    setResAPI(null);
    try {
      const r = await api('/compras_publicas/importar-api', { metodo: 'POST', cuerpo: { palabra, fuente, paginas: Number(paginas), soloJalisco } });
      setResAPI(r);
      avisar(r.mensaje);
    } catch (err) {
      setResAPI({ error: true, mensaje: err.message, ...(err.datos || {}) });
      avisar(err.message, 'error');
    } finally {
      setCargandoAPI(false);
    }
  };

  const importarArchivo = async (e) => {
    e.preventDefault();
    if (!archivo) return;
    setCargandoArchivo(true);
    setResArchivo(null);
    try {
      const r = await api('/compras_publicas/importar-archivo', { metodo: 'POST', archivo });
      setResArchivo(r);
      avisar(r.mensaje);
    } catch (err) {
      setResArchivo({ error: true, mensaje: err.message });
      avisar(err.message, 'error');
    } finally {
      setCargandoArchivo(false);
    }
  };

  return (
    <div className="admin-grid dos-columnas">
      <form className="caja" onSubmit={importarAPI}>
        <h2><Icono nombre="nube" /> Importar desde API de Postor</h2>
        <p className="tenue">
          Consulta en vivo la API abierta de <a href="https://postor.com.mx/api-docs" target="_blank" rel="noreferrer">Postor</a> (sin API Key) y guarda las licitaciones en MongoDB sin duplicarlas.
          Si la API no responde se usa la última respuesta guardada como respaldo.
        </p>
        <div className="form-grid">
          <div className="campo campo-ancho">
            <label htmlFor="palabra">Palabra clave</label>
            <input id="palabra" value={palabra} onChange={(e) => setPalabra(e.target.value)} placeholder="Ej. computo, medicamento, uniformes" />
          </div>
          <div className="campo">
            <label htmlFor="fuente">Fuente</label>
            <select id="fuente" value={fuente} onChange={(e) => setFuente(e.target.value)}>
              <option value="estatales">Licitaciones estatales</option>
              <option value="federales">Federales (ComprasMX)</option>
              <option value="ambas">Ambas</option>
            </select>
          </div>
          <div className="campo">
            <label htmlFor="paginas">Páginas (máx. 5)</label>
            <input id="paginas" type="number" min="1" max="5" value={paginas} onChange={(e) => setPaginas(e.target.value)} />
          </div>
          <label className="check campo-ancho">
            <input type="checkbox" checked={soloJalisco} onChange={(e) => setSoloJalisco(e.target.checked)} /> Solo Jalisco (estado 14 en Postor)
          </label>
        </div>
        <button className="btn btn-primario" disabled={cargandoAPI}>
          <Icono nombre="nube" tam={16} /> {cargandoAPI ? 'Consultando Postor…' : 'Consultar e importar'}
        </button>
        <Resultado r={resAPI} />
      </form>

      <form className="caja" onSubmit={importarArchivo}>
        <h2><Icono nombre="subir" /> Carga masiva por archivo</h2>
        <p className="tenue">
          Sube un <span className="mono">.json</span> (arreglo de contratos) o <span className="mono">.csv</span> con encabezados como
          <span className="mono"> titulo_licitacion, dependencia, monto_adjudicado, presupuesto_base, cantidad, estado, fecha_publicacion</span>. Máximo 5 MB.
        </p>
        <label className="zona-archivo">
          <input type="file" accept=".json,.csv,application/json,text/csv" onChange={(e) => setArchivo(e.target.files[0] || null)} />
          <Icono nombre="subir" tam={28} />
          <span>{archivo ? archivo.name : 'Haz clic o arrastra aquí tu archivo'}</span>
          {archivo && <span className="mono tenue">{(archivo.size / 1024).toFixed(1)} KB</span>}
        </label>
        <button className="btn btn-primario" disabled={!archivo || cargandoArchivo}>
          {cargandoArchivo ? 'Procesando…' : 'Importar archivo'}
        </button>
        <Resultado r={resArchivo} />
      </form>
    </div>
  );
}
