import { useCallback, useEffect, useState } from 'react';
import { api, query, urlCSV } from '../api/cliente.js';
import CompraCard from '../components/CompraCard.jsx';
import ModalComparacion from '../components/ModalComparacion.jsx';
import { LeyendaSemaforo } from '../components/Semaforo.jsx';
import Icono from '../components/Icono.jsx';
import { ESTADOS, formatoCompacto, formatoMXN } from '../utils/formato.js';

const FILTROS_INICIALES = { buscar: '', estado: '', dependencia: '', alerta: '', orden: '' };
const SUGERENCIAS = ['laptop', 'medicamento', 'uniforme', 'llanta', 'mobiliario'];

/** Portal ciudadano: 100 % abierto, sin login (RNF01) */
export default function PortalCiudadano() {
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [texto, setTexto] = useState('');
  const [datos, setDatos] = useState({ compras: [], resumen: null, total: 0 });
  const [dependencias, setDependencias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [abierta, setAbierta] = useState(null);

  const cargar = useCallback(async (f) => {
    setCargando(true);
    setError('');
    try {
      setDatos(await api(`/compras_publicas${query(f)}`));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(filtros); }, [filtros, cargar]);
  useEffect(() => { api('/compras_publicas/dependencias').then(setDependencias).catch(() => {}); }, []);

  const cambiar = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: valor }));
  const buscar = (e) => { e.preventDefault(); cambiar('buscar', texto.trim()); };
  const limpiar = () => { setTexto(''); setFiltros(FILTROS_INICIALES); };
  const hayFiltros = Object.values(filtros).some(Boolean);
  const cerrarModal = useCallback(() => setAbierta(null), []);
  const r = datos.resumen;

  return (
    <>
      <section className="hero">
        <div className="contenedor hero-contenido">
          <p className="hero-chip"><Icono nombre="escudo" tam={14} /> Consulta abierta · sin registro · datos de Jalisco</p>
          <h1>
            ¿Cuánto pagó el gobierno?<br />
            <span className="rosa-neon">¿Cuánto cuesta en la calle?</span>
          </h1>
          <p className="hero-texto">
            Escribe lo que quieras revisar. Te mostramos lo que pagó el gobierno de Jalisco, lo que cuesta normalmente y si hay señales de sobreprecio.
          </p>

          <form className="buscador" role="search" onSubmit={buscar}>
            <Icono nombre="buscar" tam={26} className="buscador-icono" />
            <label htmlFor="busqueda" className="sr-only">Buscar compras públicas</label>
            <input
              id="busqueda"
              type="search"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Ej. laptops, medicamentos, uniformes, patrullas…"
              autoComplete="off"
            />
            <button type="submit" className="btn btn-primario btn-grande">Buscar</button>
          </form>
          <div className="sugerencias">
            <span className="tenue">Prueba con:</span>
            {SUGERENCIAS.map((s) => (
              <button key={s} type="button" className="chip" onClick={() => { setTexto(s); cambiar('buscar', s); }}>{s}</button>
            ))}
          </div>
        </div>
      </section>

      <div className="contenedor portal">
        <ol className="pasos" aria-label="Cómo funciona">
          <li><span className="paso-num">1</span><div><strong>Buscas</strong><p>Un producto, servicio o dependencia.</p></div></li>
          <li><span className="paso-num">2</span><div><strong>Comparamos</strong><p>Lo que pagó el gobierno contra lo que cuesta en la calle.</p></div></li>
          <li><span className="paso-num">3</span><div><strong>Te avisamos</strong><p>Con un semáforo si el precio parece justo o elevado.</p></div></li>
        </ol>
        <section className="kpis" aria-label="Resumen">
          <div className="kpi">
            <span className="kpi-etiqueta">Compras revisadas</span>
            <strong className="kpi-valor mono">{r ? r.total : '—'}</strong>
          </div>
          <div className="kpi">
            <span className="kpi-etiqueta">Dinero público analizado</span>
            <strong className="kpi-valor mono" title={r ? formatoMXN(r.gasto_total) : ''}>{r ? `$${formatoCompacto(r.gasto_total)}` : '—'}</strong>
          </div>
          <div className="kpi kpi-rosa">
            <span className="kpi-etiqueta">Con sobreprecio crítico</span>
            <strong className="kpi-valor mono">{r ? r.rojo : '—'}</strong>
          </div>
          <div className="kpi kpi-ambar">
            <span className="kpi-etiqueta">Con margen sospechoso</span>
            <strong className="kpi-valor mono">{r ? r.ambar : '—'}</strong>
          </div>
          <div className="kpi">
            <span className="kpi-etiqueta">Pagado de más (estimado)</span>
            <strong className="kpi-valor mono rosa" title={r ? formatoMXN(r.sobreprecio_total) : ''}>{r ? `$${formatoCompacto(r.sobreprecio_total)}` : '—'}</strong>
          </div>
        </section>

        <section className="panel-filtros" aria-label="Filtros">
          <div className="filtros-fila">
            <div className="campo">
              <label htmlFor="f-estado">Estado de la compra</label>
              <select id="f-estado" value={filtros.estado} onChange={(e) => cambiar('estado', e.target.value)}>
                <option value="">Todos</option>
                {ESTADOS.map((e) => <option key={e}>{e}</option>)}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="f-dep">Dependencia</label>
              <select id="f-dep" value={filtros.dependencia} onChange={(e) => cambiar('dependencia', e.target.value)}>
                <option value="">Todas</option>
                {dependencias.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="f-orden">Ordenar por</label>
              <select id="f-orden" value={filtros.orden} onChange={(e) => cambiar('orden', e.target.value)}>
                <option value="">Más recientes</option>
                <option value="sobreprecio">Mayor sobreprecio</option>
              </select>
            </div>
            <a className="btn btn-secundario" href={urlCSV(filtros)} download>
              <Icono nombre="descargar" tam={16} /> Descargar CSV
            </a>
          </div>
          <div className="filtros-fila filtros-semaforo" role="group" aria-label="Filtrar por semáforo">
            {[
              ['', 'Todas'],
              ['rojo', 'Sobreprecio crítico'],
              ['ambar', 'Margen sospechoso'],
              ['verde', 'Precio justo'],
              ['sin_referencia', 'Sin referencia']
            ].map(([valor, texto]) => (
              <button
                key={valor || 'todas'}
                type="button"
                className={`chip chip-${valor || 'todas'} ${filtros.alerta === valor ? 'activo' : ''}`}
                aria-pressed={filtros.alerta === valor}
                onClick={() => cambiar('alerta', valor)}
              >
                {texto}
              </button>
            ))}
            {hayFiltros && <button type="button" className="btn-enlace" onClick={limpiar}>Limpiar filtros</button>}
          </div>
          <LeyendaSemaforo />
        </section>

        <section aria-live="polite" aria-busy={cargando}>
          <div className="seccion-titulo">
            <h2>{filtros.buscar ? <>Resultados para <span className="rosa">“{filtros.buscar}”</span></> : 'Compras públicas recientes'}</h2>
            <span className="mono tenue">{datos.total} registro(s)</span>
          </div>

          {error && <div className="aviso aviso-error">{error}</div>}
          {cargando && !error && (
            <div className="rejilla">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="tarjeta-esqueleto" />)}</div>
          )}
          {!cargando && !error && datos.compras.length === 0 && (
            <div className="estado-vacio">
              <p className="estado-vacio-icono"><Icono nombre="buscar" tam={28} /></p>
              <p>No encontramos compras con esos criterios. Prueba con otra palabra o limpia los filtros.</p>
            </div>
          )}
          {!cargando && !error && datos.compras.length > 0 && (
            <div className="rejilla">
              {datos.compras.map((c) => <CompraCard key={c._id} compra={c} onAbrir={setAbierta} />)}
            </div>
          )}
        </section>
      </div>

      {abierta && <ModalComparacion id={abierta} onCerrar={cerrarModal} />}
    </>
  );
}
