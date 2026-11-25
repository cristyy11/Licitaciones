import { useEffect, useState } from 'react';
import { api } from '../../api/cliente.js';
import { useToast } from '../../context/ToastContext.jsx';
import Icono from '../../components/Icono.jsx';
import { formatoMXN, formatoFecha } from '../../utils/formato.js';

const VACIO = { nombre_producto: '', categoria: '', precio_promedio_mercado: '', unidad_medida: '' };

/** RF05: CRUD completo de precios de mercado */
export default function TabPrecios() {
  const [precios, setPrecios] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editando, setEditando] = useState(null);
  const [filtro, setFiltro] = useState('');
  const [guardando, setGuardando] = useState(false);
  const avisar = useToast();

  const cargar = () => api('/precios_mercado').then(setPrecios).catch((e) => avisar(e.message, 'error'));
  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const cancelar = () => { setForm(VACIO); setEditando(null); };

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const cuerpo = { ...form, precio_promedio_mercado: Number(form.precio_promedio_mercado) };
      const r = editando
        ? await api(`/precios_mercado/${editando}`, { metodo: 'PUT', cuerpo })
        : await api('/precios_mercado', { metodo: 'POST', cuerpo });
      avisar(r.mensaje);
      cancelar();
      cargar();
    } catch (err) {
      avisar(err.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  const editar = (p) => {
    setEditando(p._id);
    setForm({ nombre_producto: p.nombre_producto, categoria: p.categoria, precio_promedio_mercado: p.precio_promedio_mercado, unidad_medida: p.unidad_medida });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const eliminar = async (p) => {
    if (!window.confirm(`¿Eliminar "${p.nombre_producto}"? Las compras vinculadas quedarán sin referencia.`)) return;
    try {
      const r = await api(`/precios_mercado/${p._id}`, { metodo: 'DELETE' });
      avisar(`${r.mensaje} (${r.compras_desvinculadas} compra(s) desvinculadas)`);
      cargar();
    } catch (err) {
      avisar(err.message, 'error');
    }
  };

  const visibles = precios.filter((p) => `${p.nombre_producto} ${p.categoria}`.toLowerCase().includes(filtro.toLowerCase()));

  return (
    <div className="admin-grid">
      <form className="caja" onSubmit={guardar}>
        <h2>{editando ? 'Editar precio de referencia' : 'Nuevo precio de referencia'}</h2>
        <p className="tenue">Es “lo que cuesta en la calle”: el precio promedio por unidad en tiendas o cotizaciones.</p>
        <div className="form-grid">
          <div className="campo campo-ancho">
            <label htmlFor="nombre_producto">Nombre del producto *</label>
            <input id="nombre_producto" name="nombre_producto" required value={form.nombre_producto} onChange={cambiar} placeholder="Ej. Laptop 15 pulgadas Core i5 16GB" />
          </div>
          <div className="campo">
            <label htmlFor="categoria">Categoría</label>
            <input id="categoria" name="categoria" value={form.categoria} onChange={cambiar} placeholder="Tecnología, Salud…" />
          </div>
          <div className="campo">
            <label htmlFor="precio_promedio_mercado">Precio promedio (MXN) *</label>
            <input id="precio_promedio_mercado" name="precio_promedio_mercado" type="number" min="0.01" step="any" required value={form.precio_promedio_mercado} onChange={cambiar} />
          </div>
          <div className="campo">
            <label htmlFor="unidad_medida">Unidad de medida *</label>
            <input id="unidad_medida" name="unidad_medida" required value={form.unidad_medida} onChange={cambiar} placeholder="Pieza, Caja, Lote" />
          </div>
        </div>
        <div className="acciones">
          <button className="btn btn-primario" disabled={guardando}>{editando ? 'Guardar cambios' : 'Registrar precio'}</button>
          {editando && <button type="button" className="btn btn-fantasma" onClick={cancelar}>Cancelar</button>}
        </div>
      </form>

      <div className="caja caja-ancha">
        <div className="caja-titulo">
          <h2>Catálogo de precios <span className="conteo">{precios.length}</span></h2>
          <input className="input-chico" placeholder="Filtrar…" value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Filtrar precios" />
        </div>
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Unidad</th><th>Actualizado</th><th aria-label="Acciones" /></tr>
            </thead>
            <tbody>
              {visibles.map((p) => (
                <tr key={p._id} className={editando === p._id ? 'fila-activa' : ''}>
                  <td>{p.nombre_producto}</td>
                  <td>{p.categoria}</td>
                  <td className="mono">{formatoMXN(p.precio_promedio_mercado, 2)}</td>
                  <td>{p.unidad_medida}</td>
                  <td className="mono tenue">{formatoFecha(p.fecha_actualizacion)}</td>
                  <td className="celda-acciones">
                    <button className="btn-icono" onClick={() => editar(p)} aria-label={`Editar ${p.nombre_producto}`}><Icono nombre="editar" tam={16} /></button>
                    <button className="btn-icono peligro" onClick={() => eliminar(p)} aria-label={`Eliminar ${p.nombre_producto}`}><Icono nombre="borrar" tam={16} /></button>
                  </td>
                </tr>
              ))}
              {!visibles.length && <tr><td colSpan="6" className="tenue">Sin precios registrados.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
