import { formatoMXN } from '../utils/formato.js';

/**
 * Dos barras horizontales: "Lo que pagó el gobierno" vs "Lo que cuesta en la calle".
 * La escala usa el mayor de los dos valores.
 */
export default function BarrasComparativas({ gobierno, referencia, alerta, etiquetaReferencia = 'Lo que cuesta en la calle' }) {
  const max = Math.max(gobierno || 0, referencia || 0, 1);
  const anchoGob = Math.max(2, Math.round(((gobierno || 0) / max) * 100));
  const anchoRef = Math.max(2, Math.round(((referencia || 0) / max) * 100));
  return (
    <div className="barras">
      <div className="barra-fila">
        <div className="barra-titulos">
          <span>Lo que pagó el gobierno</span>
          <strong className="mono">{formatoMXN(gobierno)}</strong>
        </div>
        <div className="barra-pista" role="img" aria-label={`Pagado por el gobierno ${formatoMXN(gobierno)}`}>
          <div className={`barra-relleno relleno-${alerta}`} style={{ width: `${anchoGob}%` }} />
        </div>
      </div>
      <div className="barra-fila">
        <div className="barra-titulos">
          <span>{etiquetaReferencia}</span>
          <strong className="mono">{formatoMXN(referencia)}</strong>
        </div>
        <div className="barra-pista" role="img" aria-label={`${etiquetaReferencia} ${formatoMXN(referencia)}`}>
          <div className="barra-relleno relleno-referencia" style={{ width: `${anchoRef}%` }} />
        </div>
      </div>
    </div>
  );
}
