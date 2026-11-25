import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import LoginAdmin from './LoginAdmin.jsx';
import TabPrecios from './admin/TabPrecios.jsx';
import TabCompras from './admin/TabCompras.jsx';
import TabImportar from './admin/TabImportar.jsx';
import TabSistema from './admin/TabSistema.jsx';
import Icono from '../components/Icono.jsx';

const TABS = [
  { id: 'precios', texto: 'Precios de mercado', Componente: TabPrecios },
  { id: 'compras', texto: 'Compras públicas', Componente: TabCompras },
  { id: 'importar', texto: 'Importar datos', Componente: TabImportar },
  { id: 'sistema', texto: 'Base de datos', Componente: TabSistema }
];

/** Ruta /admin: muestra el login si no hay sesión de administrador */
export default function Admin() {
  const { usuario, esAdmin, verificando, cerrarSesion } = useAuth();
  const [tab, setTab] = useState('precios');

  if (verificando) return <div className="contenedor cargando"><span className="spinner" aria-hidden="true" /> Verificando sesión…</div>;
  if (!esAdmin) return <LoginAdmin mensaje={usuario ? 'Tu cuenta no tiene permisos de administrador.' : ''} />;

  const Activo = TABS.find((t) => t.id === tab).Componente;
  return (
    <div className="contenedor admin">
      <header className="admin-cabeza">
        <div>
          <p className="eyebrow">Panel de administración</p>
          <h1>Hola, {usuario.nombre}</h1>
          <p className="tenue mono">{usuario.correo} · rol: {usuario.rol}</p>
        </div>
        <button type="button" className="btn btn-secundario" onClick={cerrarSesion}>
          <Icono nombre="salir" tam={16} /> Cerrar sesión
        </button>
      </header>

      <nav className="tabs" role="tablist" aria-label="Secciones del panel">
        {TABS.map((t, i) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'activo' : ''}`} onClick={() => setTab(t.id)}>
            {t.texto}
          </button>
        ))}
      </nav>
      <section role="tabpanel"><Activo /></section>
    </div>
  );
}
