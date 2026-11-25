import { useEffect, useState } from 'react';
import { api } from '../../api/cliente.js';
import { useToast } from '../../context/ToastContext.jsx';
import Icono from '../../components/Icono.jsx';

/** RF06: sincronización y depuración de la base de datos */
export default function TabSistema() {
  const avisar = useToast();
  const [estado, setEstado] = useState(null);
  const [json, setJson] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [origen, setOrigen] = useState('seed');

  const cargar = () => api('/sistema/estado').then(setEstado).catch((e) => avisar(e.message, 'error'));
  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ejecutar = async (fn) => {
    setOcupado(true);
    try {
      avisar((await fn()).mensaje);
      cargar();
    } catch (e) {
      avisar(e.message, 'error');
    } finally {
      setOcupado(false);
    }
  };

  const depurar = (criterio, texto) => {
    if (!window.confirm(`¿Seguro? Se eliminarán ${texto}. No se puede deshacer.`)) return;
    ejecutar(() => api('/compras_publicas/depurar', { metodo: 'DELETE', cuerpo: { criterio, origen } }));
  };

  const sincronizar = (e) => {
    e.preventDefault();
    let datos;
    try {
      datos = JSON.parse(json);
    } catch {
      return avisar('El texto no es un JSON válido', 'error');
    }
    ejecutar(() => api('/compras_publicas/sync', { metodo: 'POST', cuerpo: datos })).then(() => setJson(''));
  };

  return (
    <div className="admin-grid dos-columnas">
      <div className="caja">
        <h2><Icono nombre="base" /> Estado de MongoDB Atlas</h2>
        {!estado ? <p className="mono tenue">cargando…</p> : (
          <>
            <div className="mini-kpis">
              {Object.entries(estado.colecciones).map(([k, v]) => (
                <div key={k}><span className="mono tenue">{k}</span><strong className="mono">{v}</strong></div>
              ))}
            </div>
            <ul className="lista-estado mono">
              <li>compras sin monto: <span className="ambar">{estado.compras_sin_monto}</span></li>
              <li>compras sin precio vinculado: {estado.compras_sin_vinculo}</li>
              {Object.entries(estado.compras_por_origen).map(([k, v]) => <li key={k}>origen {k}: {v}</li>)}
            </ul>
          </>
        )}
        <button className="btn btn-secundario" disabled={ocupado} onClick={() => ejecutar(() => api('/compras_publicas/revincular', { metodo: 'POST' }))}>
          <Icono nombre="enlace" tam={16} /> Re-vincular precios por nombre
        </button>
      </div>

      <div className="caja">
        <h2><Icono nombre="borrar" /> Depuración</h2>
        <p className="tenue">Limpia registros que ensucian el análisis.</p>
        <div className="botonera">
          <button className="btn btn-peligro" disabled={ocupado} onClick={() => depurar('duplicados', 'las compras duplicadas (se conserva la más antigua)')}>Eliminar duplicados</button>
          <button className="btn btn-peligro" disabled={ocupado} onClick={() => depurar('sin_monto', 'todas las compras sin monto adjudicado')}>Eliminar compras sin monto</button>
        </div>
        <div className="fila-controles">
          <select className="input-chico" value={origen} onChange={(e) => setOrigen(e.target.value)} aria-label="Origen a eliminar">
            <option value="seed">Demostración (seed)</option>
            <option value="api_postor">API Postor</option>
            <option value="archivo">Archivo</option>
            <option value="sync">Sync JSON</option>
            <option value="manual">Manual</option>
          </select>
          <button className="btn btn-peligro" disabled={ocupado} onClick={() => depurar('origen', `todas las compras con origen "${origen}"`)}>Eliminar por origen</button>
        </div>
      </div>

      <form className="caja caja-ancha" onSubmit={sincronizar}>
        <h2>Sincronizar contratos (JSON)</h2>
        <p className="tenue">Pega un arreglo JSON de contratos. Se insertan sin duplicar y se vinculan automáticamente a precios de mercado.</p>
        <textarea className="mono" rows="7" value={json} onChange={(e) => setJson(e.target.value)}
          placeholder='[{"titulo_licitacion":"Compra de tóner","dependencia":"Fiscalía","presupuesto_base":10000,"monto_adjudicado":14000,"cantidad":8}]' />
        <button className="btn btn-primario" disabled={ocupado || !json.trim()}>Sincronizar</button>
      </form>
    </div>
  );
}
