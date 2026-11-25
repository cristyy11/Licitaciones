import { SEMAFORO, formatoPct } from '../utils/formato.js';

/** Insignia del semáforo (píldora de color) */
export function InsigniaAlerta({ alerta = 'sin_referencia', porcentaje, compacta = false }) {
  const s = SEMAFORO[alerta] || SEMAFORO.sin_referencia;
  return (
    <span className={`insignia insignia-${alerta}`} title={s.explicacion}>
      <span className="insignia-led" aria-hidden="true" />
      {compacta ? s.corto : s.etiqueta}
      {porcentaje !== null && porcentaje !== undefined && alerta !== 'sin_referencia' && (
        <span className="mono">{formatoPct(porcentaje)}</span>
      )}
    </span>
  );
}

/** Leyenda explicativa del semáforo para el ciudadano */
export function LeyendaSemaforo() {
  return (
    <ul className="leyenda" aria-label="Cómo leer el semáforo">
      {['verde', 'ambar', 'rojo'].map((n) => (
        <li key={n}>
          <span className={`leyenda-punto punto-${n}`} aria-hidden="true" />
          <strong>{SEMAFORO[n].etiqueta}</strong>
          <span className="tenue mono">{n === 'verde' ? '≤ 15 %' : n === 'ambar' ? '15–30 %' : '> 30 %'}</span>
        </li>
      ))}
    </ul>
  );
}
