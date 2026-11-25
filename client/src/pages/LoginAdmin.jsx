import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import Icono from '../components/Icono.jsx';

/** Pantalla de acceso que aparece en /admin cuando no hay sesión válida */
export default function LoginAdmin({ mensaje }) {
  const { iniciarSesion, cerrarSesion } = useAuth();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const u = await iniciarSesion(correo.trim(), password);
      if (u.rol !== 'administrador') {
        cerrarSesion();
        setError('Tu cuenta no tiene permisos de administrador.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="login-zona">
      <form className="login-tarjeta" onSubmit={enviar} noValidate>
        <div className="login-sello"><Icono nombre="escudo" tam={30} /></div>
        <p className="eyebrow">Acceso restringido</p>
        <h1>Consola de Administración</h1>
        <p className="tenue">Solo el equipo administrador puede editar precios y depurar la base de datos. La consulta ciudadana sigue siendo libre.</p>

        {mensaje && <div className="aviso">{mensaje}</div>}
        {error && <div className="aviso aviso-error" role="alert">{error}</div>}

        <div className="campo">
          <label htmlFor="correo">Correo</label>
          <input id="correo" type="email" autoComplete="username" required value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="admin@monitorjalisco.mx" />
        </div>
        <div className="campo">
          <label htmlFor="password">Contraseña</label>
          <div className="input-con-boton">
            <input id="password" type={verPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            <button type="button" className="btn-enlace" onClick={() => setVerPassword((v) => !v)}>{verPassword ? 'Ocultar' : 'Mostrar'}</button>
          </div>
        </div>
        <button type="submit" className="btn btn-primario btn-bloque btn-grande" disabled={enviando || !correo || !password}>
          <Icono nombre="candado" tam={16} /> {enviando ? 'Verificando…' : 'Entrar al panel'}
        </button>
        <p className="tenue pie-login">Sesión protegida con JWT · contraseñas cifradas con bcrypt</p>
      </form>
    </section>
  );
}
