const API_COMPRAS = '/api/compras_publicas';

const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const estadoFilter = document.getElementById('estadoFilter');
const resetBtn = document.getElementById('resetBtn');
const contractsGrid = document.getElementById('contractsGrid');
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');

const kpiTotal = document.getElementById('kpiTotal');
const kpiMonto = document.getElementById('kpiMonto');
const kpiAlertas = document.getElementById('kpiAlertas');

const compareModal = document.getElementById('compareModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const modalDependencia = document.getElementById('modalDependencia');
const modalTitulo = document.getElementById('modalTitulo');
const modalBody = document.getElementById('modalBody');

const formatMXN = (num) => new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 0
}).format(num || 0);

// Cargar compras desde el backend con filtros opcionales
async function cargarCompras(buscar = '', estado = '') {
  loadingState.classList.remove('hidden');
  emptyState.classList.add('hidden');
  contractsGrid.innerHTML = '';

  try {
    const params = new URLSearchParams();
    if (buscar) params.append('buscar', buscar);
    if (estado) params.append('estado', estado);

    const res = await fetch(`${API_COMPRAS}?${params.toString()}`);
    const compras = await res.json();

    loadingState.classList.add('hidden');
    actualizarKPIs(compras);

    if (!Array.isArray(compras) || compras.length === 0) {
      emptyState.classList.remove('hidden');
      return;
    }

    renderizarTarjetas(compras);
  } catch (error) {
    loadingState.textContent = 'Error al conectar con el servidor.';
  }
}

function actualizarKPIs(compras) {
  kpiTotal.textContent = compras.length;
  const totalGastado = compras.reduce((acc, c) => acc + (Number(c.monto_adjudicado) || 0), 0);
  kpiMonto.textContent = formatMXN(totalGastado);

  let alertas = 0;
  compras.forEach(c => {
    if (c.precioMercadoId && c.precioMercadoId.precio_promedio_mercado) {
      const pct = ((c.monto_adjudicado - c.precioMercadoId.precio_promedio_mercado) / c.precioMercadoId.precio_promedio_mercado) * 100;
      if (pct > 15) alertas++;
    }
  });
  kpiAlertas.textContent = alertas;
}

function obtenerBadgeRiesgo(compra) {
  if (!compra.precioMercadoId || !compra.precioMercadoId.precio_promedio_mercado) {
    return `<span class="badge badge-neutral">Sin referencia</span>`;
  }
  const ref = compra.precioMercadoId.precio_promedio_mercado;
  const pct = ((compra.monto_adjudicado - ref) / ref) * 100;

  if (pct > 30) return `<span class="badge badge-danger">Sobreprecio +${pct.toFixed(0)}%</span>`;
  if (pct > 15) return `<span class="badge badge-warn">Atención +${pct.toFixed(0)}%</span>`;
  return `<span class="badge badge-ok">Precio Justo</span>`;
}

function renderizarTarjetas(compras) {
  contractsGrid.innerHTML = compras.map(c => `
    <article class="contract-card">
      <div>
        <div class="card-top">
          <span class="dep-tag">${c.dependencia}</span>
          ${obtenerBadgeRiesgo(c)}
        </div>
        <h3 style="margin-top: 0.75rem;">${c.titulo_licitacion}</h3>
        <p class="contract-desc" style="margin-top: 0.35rem;">${c.descripcion_bienes}</p>
      </div>

      <div>
        <div class="price-box">
          <div>
            <span>Pagado por el gobierno</span>
            <strong>${formatMXN(c.monto_adjudicado)}</strong>
          </div>
          <div style="text-align: right;">
            <span>Estatus</span>
            <strong style="font-size: 0.85rem;">${c.estado}</strong>
          </div>
        </div>
        <button type="button" class="btn btn-primary" style="width: 100%; margin-top: 0.85rem;" onclick="abrirComparativa('${c._id}')">
          Comparar contra mercado
        </button>
      </div>
    </article>
  `).join('');
}

// Llamar al endpoint de comparación del backend
async function abrirComparativa(id) {
  compareModal.classList.add('active');
  modalDependencia.textContent = 'Analizando...';
  modalTitulo.textContent = 'Calculando comparativa de precios';
  modalBody.innerHTML = '<p style="text-align:center; color:#64748B;">Consultando precios de referencia...</p>';

  try {
    const res = await fetch(`${API_COMPRAS}/${id}/comparar`);
    const data = await res.json();

    if (!res.ok) {
      modalDependencia.textContent = data.compra ? data.compra.dependencia : 'Aviso';
      modalTitulo.textContent = data.compra ? data.compra.titulo_licitacion : 'Sin datos';
      modalBody.innerHTML = `<div class="state-box">${data.mensaje || 'No hay precio de mercado registrado para comparar esta compra.'}</div>`;
      return;
    }

    const { compra, precio_mercado, diferencia, porcentaje_sobreprecio, alerta } = data;
    modalDependencia.textContent = compra.dependencia;
    modalTitulo.textContent = compra.titulo_licitacion;

    const maxVal = Math.max(compra.monto_adjudicado, precio_mercado, 1);
    const govWidth = Math.round((compra.monto_adjudicado / maxVal) * 100);
    const mktWidth = Math.round((precio_mercado / maxVal) * 100);
    const signo = diferencia > 0 ? '+' : '';

    const textosAlerta = {
      rojo: { titulo: 'Alerta de Sobreprecio', desc: 'El gobierno pagó muy por encima del precio promedio en tiendas.' },
      amarillo: { titulo: 'Variación Sospechosa', desc: 'El costo supera el rango habitual de mercado.' },
      normal: { titulo: 'Precio Dentro de Mercado', desc: 'El costo pagado es competitivo frente al precio promedio.' }
    };

    modalBody.innerHTML = `
      <div class="alert-banner ${alerta}">
        <div>
          <strong>${textosAlerta[alerta].titulo}</strong>
          <p style="font-size: 0.82rem; margin-top: 0.2rem;">${textosAlerta[alerta].desc}</p>
        </div>
        <div class="alert-pct">${signo}${porcentaje_sobreprecio}%</div>
      </div>

      <div class="bar-group">
        <div>
          <div class="bar-header">
            <span>Pagado por el Gobierno</span>
            <span>${formatMXN(compra.monto_adjudicado)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill bar-gov" style="width: ${govWidth}%"></div></div>
        </div>

        <div>
          <div class="bar-header">
            <span>Precio Promedio en Mercado</span>
            <span>${formatMXN(precio_mercado)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill bar-mkt" style="width: ${mktWidth}%"></div></div>
        </div>
      </div>

      <div class="price-box">
        <span>Diferencia neta detectada</span>
        <strong>${signo}${formatMXN(diferencia)}</strong>
      </div>
    `;
  } catch (error) {
    modalBody.innerHTML = '<div class="state-box">Error al obtener la comparativa del servidor.</div>';
  }
}

// Eventos
searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = searchInput.value.trim();
  const est = estadoFilter.value;
  if (q || est) resetBtn.classList.remove('hidden');
  cargarCompras(q, est);
});

resetBtn.addEventListener('click', () => {
  searchForm.reset();
  resetBtn.classList.add('hidden');
  cargarCompras();
});

closeModalBtn.addEventListener('click', () => compareModal.classList.remove('active'));
compareModal.addEventListener('click', (e) => {
  if (e.target === compareModal) compareModal.classList.remove('active');
});

cargarCompras();