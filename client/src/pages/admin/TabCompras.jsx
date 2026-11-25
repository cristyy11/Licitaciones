import { useEffect, useState } from 'react';
import { api, query } from '../../api/cliente.js';
import { useToast } from '../../context/ToastContext.jsx';
import Icono from '../../components/Icono.jsx';
import { InsigniaAlerta } from '../../components/Semaforo.jsx';
import { ESTADOS, formatoMXN, formatoFecha } from '../../utils/formato.js';

const VACIO = {
  titulo_licitacion: '', dependencia: '', descripcion_bienes: '', cantidad: 1, presupuesto_base: '', monto_adjudicado: '',
  estado: 'Adjudicado', fecha_publicacion: new Date().toISOString().slice(0, 10), producto_referencia_id: '', folio: ''
};

/** RF06: registro, edición y eliminación de compras públicas */
export default function TabCompras() {
  const [compras, setCompras] = useState([]);
  const [precios, setPrecios] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editando, setEditando] = useState(null);
  const [buscar, setBuscar] = useState('');
  const [origen, setOrigen] = useState('');
  const avisar = useToast();

  const cargar = () =>
    api(`/compras_publicas${query({ buscar, origen, limite: 1000 })}`).then((d) => setCompras(d.compras)).catch((e) => avisar(e.message, 'error'));
  useEffect(() => { cargar(); }, [origen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api('/precios_mercado').then(setPrecios).catch(() => {}); }, []);

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const cancelar = () => { setForm(VACIO); setEditando(null); };

  const guardar = async (e) => {
    e.preventDefault();
    const cuerpo = {
      ...form,
      cantidad: Number(form.cantidad) || 1,
      presupuesto_base: form.presupuesto_base === '' ? null : Number(form.presupuesto_base),
      monto_adjudicado: form.monto_adjudicado === '' ? null : Number(form.monto_adjudicado),
      producto_referencia_id: form.producto_referencia_id || null
    };
    try {
      const r = editando
        ? await api(`/compras_publicas/${editando}`, { metodo: 'PUT', cuerpo })
        : await api('/compras_publicas', { metodo: 'POST', cuerpo });
      avisar(r.mensaje);
      cancelar();
      cargar();
    } catch (err) {
      avisar(err.message, 'error');
    }
  };

  const editar = (c) => {
    setEditando(c._id);
    setForm({
      titulo_licitacion: c.titulo_licitacion, dependencia: c.dependencia, descripcion_bienes: c.descripcion_bienes || '',
      cantidad: c.cantidad || 1, presupuesto_base: c.presupuesto_base ?? '', monto_adjudicado: c.monto_adjudicado ?? '',
      estado: c.estado, fecha_publicacion: c.fecha_publicacion ? c.fecha_publicacion.slice(0, 10) : '',
      producto_referencia_id: c.producto_referencia_id?._id || '', folio: c.folio || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const eliminar = async (c) => {
    if (!window.confirm(`¿Eliminar la compra "${c.titulo_licitacion}"? Esta acción no se puede deshacer.`)) return;
    try {
      avisar((await api(`/compras_publicas/${c._id}`, { metodo: 'DELETE' })).mensaje);
      cargar();
    } catch (err) {
      avisar(err.message, 'error');
    }
  };

  return (
    <div className="admin-grid">
      <form className="caja" onSubmit={guardar}>
        <h2>{editando ? 'Editar compra pública' : 'Registrar compra pública'}</h2>
        <div className="form-grid">
          <div className="campo campo-ancho">
            <label htmlFor="titulo_licitacion">Título de la licitación *</label>
            <input id="titulo_licitacion" name="titulo_licitacion" required value={form.titulo_licitacion} onChange={cambiar} />
          </div>
          <div className="campo campo-ancho">
            <label htmlFor="dependencia">Dependencia *</label>
            <input id="dependencia" name="dependencia" required value={form.dependencia} onChange={cambiar} placeholder="Ej. Secretaría de Salud Jalisco" />
          </div>
          <div className="campo campo-ancho">
            <label htmlFor="descripcion_bienes">Descripción de bienes</label>
            <textarea id="descripcion_bienes" name="descripcion_bienes" rows="2" value={form.descripcion_bienes} onChange={cambiar} />
          </div>
          <div className="campo">
            <label htmlFor="folio">Folio / Núm. de procedimiento</label>
            <input id="folio" name="folio" value={form.folio} onChange={cambiar} />
          </div>
          <div className="campo">
            <label htmlFor="cantidad">Cantidad comprada</label>
            <input id="cantidad" name="cantidad" type="number" min="1" value={form.cantidad} onChange={cambiar} />
          </div>
          <div className="campo">
            <label htmlFor="presupuesto_base">Presupuesto base (MXN)</label>
            <input id="presupuesto_base" name="presupuesto_base" type="number" min="0" step="any" value={form.presupuesto_base} onChange={cambiar} />
          </div>
          <div className="campo">
            <label htmlFor="monto_adjudicado">Monto adjudicado (MXN)</label>
            <input id="monto_adjudicado" name="monto_adjudicado" type="number" min="0" step="any" value={form.monto_adjudicado} onChange={cambiar} />
          </div>
          <div className="campo">
            <label htmlFor="estado">Estado</label>
            <select id="estado" name="estado" value={form.estado} onChange={cambiar}>{ESTADOS.map((e) => <option key={e}>{e}</option>)}</select>
          </div>
          <div className="campo">
            <label htmlFor="fecha_publicacion">Fecha de publicación</label>
            <input id="fecha_publicacion" name="fecha_publicacion" type="date" value={form.fecha_publicacion} onChange={cambiar} />
          </div>
          <div className="campo campo-ancho">
            <label htmlFor="producto_referencia_id">Precio de mercado vinculado</label>
            <select id="producto_referencia_id" name="producto_referencia_id" value={form.producto_referencia_id} onChange={cambiar}>
              <option value="">— Buscar coincidencia automática por nombre —</option>
              {precios.map((p) => <option key={p._id} value={p._id}>{p.nombre_producto} · {formatoMXN(p.precio_promedio_mercado)} / {p.unidad_medida}</option>)}
            </select>
          </div>
        </div>
        <div className="acciones">
          <button className="btn btn-primario">{editando ? 'Guardar cambios' : 'Registrar compra'}</button>
          {editando && <button type="button" className="btn btn-fantasma" onClick={cancelar}>Cancelar</button>}
        </div>
      </form>

      <div className="caja caja-ancha">
        <div className="caja-titulo">
          <h2>Compras registradas <span className="conteo">{compras.length}</span></h2>
          <form className="fila-controles" onSubmit={(e) => { e.preventDefault(); cargar(); }}>
            <input className="input-chico" placeholder="Buscar…" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar compras" />
            <select className="input-chico" value={origen} onChange={(e) => setOrigen(e.target.value)} aria-label="Filtrar por origen">
              <option value="">Todos los orígenes</option>
              <option value="manual">Manual</option>
              <option value="api_postor">API Postor</option>
              <option value="archivo">Archivo</option>
              <option value="sync">Sync JSON</option>
              <option value="seed">Demostración</option>
            </select>
          </form>
        </div>
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr><th>Licitación</th><th>Monto</th><th>Semáforo</th><th>Origen</th><th>Fecha</th><th aria-label="Acciones" /></tr>
            </thead>
            <tbody>
              {compras.map((c) => (
                <tr key={c._id} className={editando === c._id ? 'fila-activa' : ''}>
                  <td>
                    <strong>{c.titulo_licitacion}</strong>
                    <div className="tenue">{c.dependencia}</div>
                  </td>
                  <td className="mono">{c.monto_adjudicado ? formatoMXN(c.monto_adjudicado) : <span className="ambar">pendiente</span>}</td>
                  <td><InsigniaAlerta alerta={c.analisis.alerta} porcentaje={c.analisis.porcentaje_sobreprecio} compacta /></td>
                  <td className="mono tenue">{c.origen}</td>
                  <td className="mono tenue">{formatoFecha(c.fecha_publicacion)}</td>
                  <td className="celda-acciones">
                    <button className="btn-icono" onClick={() => editar(c)} aria-label="Editar"><Icono nombre="editar" tam={16} /></button>
                    <button className="btn-icono peligro" onClick={() => eliminar(c)} aria-label="Eliminar"><Icono nombre="borrar" tam={16} /></button>
                  </td>
                </tr>
              ))}
              {!compras.length && <tr><td colSpan="6" className="tenue">Sin compras registradas.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
