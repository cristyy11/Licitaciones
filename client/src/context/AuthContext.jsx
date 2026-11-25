import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenGuardado } from '../api/cliente.js';

const AuthContext = createContext(null);

/**
 * Estado global de autenticación.
 * Al cargar la app valida el token guardado con GET /api/auth/perfil.
 */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [verificando, setVerificando] = useState(true);

  const cerrarSesion = useCallback(() => {
    tokenGuardado.borrar();
    setUsuario(null);
  }, []);

  useEffect(() => {
    let activo = true;
    (async () => {
      if (!tokenGuardado.leer()) return setVerificando(false);
      try {
        const { usuario: u } = await api('/auth/perfil');
        if (activo) setUsuario(u);
      } catch {
        tokenGuardado.borrar();
      } finally {
        if (activo) setVerificando(false);
      }
    })();
    const alExpirar = () => cerrarSesion();
    window.addEventListener('sesion-expirada', alExpirar);
    return () => { activo = false; window.removeEventListener('sesion-expirada', alExpirar); };
  }, [cerrarSesion]);

  const iniciarSesion = async (correo, password) => {
    const datos = await api('/auth/login', { metodo: 'POST', cuerpo: { correo, password } });
    tokenGuardado.guardar(datos.token);
    setUsuario(datos.usuario);
    return datos.usuario;
  };

  const esAdmin = usuario?.rol === 'administrador';

  return (
    <AuthContext.Provider value={{ usuario, esAdmin, verificando, iniciarSesion, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
