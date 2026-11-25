import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Icono from './Icono.jsx';

export default function Navbar() {
  const { usuario, esAdmin, cerrarSesion } = useAuth();
  return (
    <header className="navbar">
      <div className="contenedor navbar-fila">
        <Link to="/" className="marca" aria-label="Monitor Ciudadano, inicio">
          <span className="marca-logo"><Icono nombre="buscar" tam={20} /></span>
          <span>
            <span className="marca-nombre">Monitor <span className="rosa">Ciudadano</span></span>
            <span className="marca-sub">Transparencia Jalisco</span>
          </span>
        </Link>
        <nav className="nav-links" aria-label="Principal">
          <NavLink to="/" end className="nav-link">Portal</NavLink>
          <NavLink to="/admin" className="nav-link"><Icono nombre="candado" tam={14} /> Admin</NavLink>
          {esAdmin && (
            <button type="button" className="btn btn-fantasma btn-sm" onClick={cerrarSesion} title={`Cerrar la sesión de ${usuario.correo}`} aria-label="Cerrar sesión">
              <Icono nombre="salir" tam={14} />
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
