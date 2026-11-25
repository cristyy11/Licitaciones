/** Íconos SVG afilados (trazo recto, sin redondeos) */
const RUTAS = {
  buscar: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></>,
  descargar: <><path d="M12 3v12"/><path d="M6 10l6 6 6-6"/><path d="M4 21h16"/></>,
  escudo: <><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M9 12l2 2 4-4"/></>,
  candado: <><rect x="4" y="10" width="16" height="11"/><path d="M8 10V7a4 4 0 018 0v3"/></>,
  salir: <><path d="M15 3h6v18h-6"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/></>,
  alerta: <><path d="M12 2L1 21h22z"/><path d="M12 9v5"/><path d="M12 17.5v.5"/></>,
  cerrar: <><path d="M5 5l14 14M19 5L5 19"/></>,
  editar: <><path d="M4 20h4L19 9l-4-4L4 16z"/></>,
  borrar: <><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 14h10l1-14"/></>,
  subir: <><path d="M12 21V9"/><path d="M6 14l6-6 6 6"/><path d="M4 3h16"/></>,
  nube: <><path d="M7 18h11a4 4 0 000-8 6 6 0 00-11.6 1.5A3.5 3.5 0 007 18z"/></>,
  enlace: <><path d="M10 14l4-4"/><path d="M8 11l-3 3a3 3 0 004 4l3-3"/><path d="M16 13l3-3a3 3 0 00-4-4l-3 3"/></>,
  bandera: <><path d="M5 21V3"/><path d="M5 4h12l-2 4 2 4H5"/></>,
  base: <><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5v.5"/></>,
  externo: <><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v6H4V6h6"/></>
};

export default function Icono({ nombre, tam = 18, className = '' }) {
  return (
    <svg className={`icono ${className}`} width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {RUTAS[nombre]}
    </svg>
  );
}
