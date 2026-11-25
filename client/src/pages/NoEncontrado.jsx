import { Link } from 'react-router-dom';
export default function NoEncontrado() {
  return (
    <section className="contenedor estado-vacio" style={{ padding: '6rem 1rem' }}>
      <p className="mono rosa" style={{ fontSize: '3rem' }}>404</p>
      <h1>Esta página no existe</h1>
      <p className="tenue">Pero la transparencia sí. Regresa al portal para seguir buscando.</p>
      <Link to="/" className="btn btn-primario" style={{ marginTop: '1rem' }}>Ir al portal</Link>
    </section>
  );
}
