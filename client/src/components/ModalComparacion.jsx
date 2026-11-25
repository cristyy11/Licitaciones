import { useEffect, useRef, useState } from 'react';
import { api } from '../api/cliente.js';
import { useToast } from '../context/ToastContext.jsx';
import BarrasComparativas from './BarrasComparativas.jsx';
import { InsigniaAlerta } from './Semaforo.jsx';
import Icono from './Icono.jsx';
import { SEMAFORO, TIPO_REFERENCIA, formatoMXN, formatoFecha, formatoPct } from '../utils/formato.js';

/** Reporte de comparación de una compra (GET /api/compras_publicas/:id/comparar) */
export default function ModalComparacion({ id, onCerrar }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [reportado, setReportado] = useState(false);
  const avisar = useToast();
  const botonCerrar = useRef(null);

  useEffect(() => {
    let activo = true;
    setDatos(null);
    setError('');
    api(`/compras_publicas/${id}/comparar`)
      .then((d) => activo && setDatos(d))
      .catch((e) => activo && setError(e.message));
    botonCerrar.current?.focus();
    const alTeclear = (e) => e.key === 'Escape' && onCerrar();
    document.addEventListener('keydown', alTeclear);
    document.body.style.overflow = 'hidden';
    return () => {
      activo = false;
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = '';
    };
  }, [id, onCerrar]);

  const reportar = async () => {
    try {
      const r = await api(`/compras_publicas/${id}/reportar`, { metodo: 'POST' });
      setReportado(true);
      setDatos((d) => ({ ...d, compra: { ...d.compra, reportes_ciudadanos: r.reportes_ciudadanos } }));
      avisar(r.mensaje);
    } catch (e) {
      avisar(e.message, 'error');
    }
  };

  const c = datos?.compra;
  const s = datos ? SEMAFORO[datos.alerta] : null;

  return (
    <div className="modal-fondo" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
        <header className="modal-cabeza">
          <div>
            <p className="eyebrow">{c ? c.dependencia : 'Analizando…'}</p>
            <h2 id="modal-titulo">{c ? c.titulo_licitacion : 'Calculando comparación'}</h2>
          </div>
          <button ref={botonCerrar} type="button" className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" />
          </button>
        </header>

        {error && <div className="aviso aviso-error">{error}</div>}
        {!datos && !error && <div className="cargando"><span className="spinner" aria-hidden="true" /> Consultando precios de referencia…</div>}

        {datos && (
          <div className="modal-cuerpo">
            <div className={`banner-alerta banner-${datos.alerta}`}>
              <div>
                <InsigniaAlerta alerta={datos.alerta} />
                <p>{s.explicacion}</p>
              </div>
              <div className="banner-pct mono">{datos.porcentaje_sobreprecio !== null ? formatoPct(datos.porcentaje_sobreprecio) : '—'}</div>
            </div>

            {datos.monto_gobierno && datos.valor_referencia ? (
              <BarrasComparativas
                gobierno={datos.monto_gobierno}
                referencia={datos.valor_referencia}
                alerta={datos.alerta}
                etiquetaReferencia={datos.tipo_referencia === 'presupuesto' ? 'Presupuesto que se planeó' : 'Lo que cuesta en la calle'}
              />
            ) : null}

            <dl className="datos-grid">
              <div>
                <dt>Diferencia</dt>
                <dd className={`mono ${datos.diferencia > 0 ? 'rosa' : 'verde'}`}>
                  {datos.diferencia !== null ? `${datos.diferencia > 0 ? '+' : ''}${formatoMXN(datos.diferencia)}` : '—'}
                </dd>
              </div>
              <div>
                <dt>¿Contra qué se comparó?</dt>
                <dd>{TIPO_REFERENCIA[datos.tipo_referencia]}</dd>
              </div>
              {datos.precio_referencia && (
                <div>
                  <dt>Precio unitario en la calle</dt>
                  <dd className="mono">
                    {formatoMXN(datos.precio_referencia.precio_promedio_mercado, 2)} / {datos.precio_referencia.unidad_medida} × {datos.cantidad}
                  </dd>
                </div>
              )}
              <div>
                <dt>Presupuesto planeado</dt>
                <dd className="mono">{formatoMXN(c.presupuesto_base)}</dd>
              </div>
              <div>
                <dt>Estado</dt>
                <dd>{c.estado}</dd>
              </div>
              <div>
                <dt>Publicado</dt>
                <dd className="mono">{formatoFecha(c.fecha_publicacion)}</dd>
              </div>
            </dl>

            <p className="nota"><Icono nombre="info" tam={16} /> {datos.etiqueta_referencia}</p>
            {c.descripcion_bienes && <p className="tenue">{c.descripcion_bienes}</p>}

            <footer className="modal-pie">
              <button type="button" className="btn btn-fantasma" onClick={reportar} disabled={reportado}>
                <Icono nombre="bandera" tam={16} /> {reportado ? 'Reporte enviado' : 'Reportar como sospechosa'}
                {c.reportes_ciudadanos > 0 && <span className="mono contador">{c.reportes_ciudadanos}</span>}
              </button>
              {c.fuente_url && (
                <a className="btn btn-fantasma" href={c.fuente_url} target="_blank" rel="noreferrer">
                  <Icono nombre="externo" tam={16} /> Ver fuente oficial
                </a>
              )}
            </footer>
          </div>
        )}
      </div>
    </div>
  );
}
