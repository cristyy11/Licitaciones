import { InsigniaAlerta } from './Semaforo.jsx';
import BarrasComparativas from './BarrasComparativas.jsx';
import { formatoMXN, formatoFecha } from '../utils/formato.js';

export default function CompraCard({ compra, onAbrir }) {
  const a = compra.analisis;
  return (
    <article className={`tarjeta-compra borde-${a.alerta}`}>
      <header className="tarjeta-cabeza">
        <span className="etiqueta-dep" title={compra.dependencia}>{compra.dependencia}</span>
        <InsigniaAlerta alerta={a.alerta} porcentaje={a.porcentaje_sobreprecio} compacta />
      </header>
      <h3 className="tarjeta-titulo">{compra.titulo_licitacion}</h3>
      <p className="mono folio">
        {compra.folio || compra._id.slice(-8).toUpperCase()} · {formatoFecha(compra.fecha_publicacion)} · {compra.estado}
      </p>

      {a.monto_gobierno && a.valor_referencia ? (
        <BarrasComparativas
          gobierno={a.monto_gobierno}
          referencia={a.valor_referencia}
          alerta={a.alerta}
          etiquetaReferencia={a.tipo_referencia === 'presupuesto' ? 'Presupuesto que se planeó' : 'Lo que cuesta en la calle'}
        />
      ) : (
        <div className="sin-dato">
          <span>Lo que pagó el gobierno</span>
          <strong className="mono">{a.monto_gobierno ? formatoMXN(a.monto_gobierno) : 'Monto aún no publicado'}</strong>
        </div>
      )}

      <button type="button" className="btn btn-secundario btn-bloque" onClick={() => onAbrir(compra._id)}>
        Ver comparación completa
      </button>
    </article>
  );
}
