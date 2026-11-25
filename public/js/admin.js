const API_PRECIOS = '/api/precios_mercado';
const API_COMPRAS = '/api/compras_publicas';

const formatMXN = (n) => new Intl.NumberFormat('es-MX', {
  style: 'currency', currency: 'MXN', maximumFractionDigits: 0
}).format(n || 0);

function mostrarToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3200);
}

// Cambio de pestañas
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// =========================================================================
// 1. GESTIÓN DE PRECIOS DE MERCADO
// =========================================================================
const precioForm = document.getElementById('precioForm');
const precioId = document.getElementById('precioId');
const tablaPrecios = document.getElementById('tablaPrecios');
const cPrecioRef = document.getElementById('cPrecioRef');
const btnCancelarPrecio = document.getElementById('btnCancelarPrecio');

async function cargarPrecios() {
  const res = await fetch(API_PRECIOS);
  const precios = await res.json();

  tablaPrecios.innerHTML = precios.map(p => `
    <tr>
      <td><strong>${p.nombre_producto}</strong></td>
      <td>${p.categoria || 'General'}</td>
      <td>${formatMXN(p.precio_promedio_mercado)}</td>
      <td>${p.unidad_medida}</td>
      <td style="display:flex; gap:0.4rem;">
        <button class="btn btn-outline btn-sm" onclick="editarPrecio('${p._id}')">Editar</button>
        <button class="btn btn-danger btn-sm" onclick="eliminarPrecio('${p._id}')">Eliminar</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="5">No hay precios registrados.</td></tr>';

  // Actualizar select de referencia en la pestaña de compras
  cPrecioRef.innerHTML = '<option value="">-- Buscar automáticamente por nombre --</option>' +
    precios.map(p => `<option value="${p._id}">${p.nombre_producto} (${formatMXN(p.precio_promedio_mercado)})</option>`).join('');
}

precioForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = precioId.value;
  const body = {
    nombre_producto: document.getElementById('pNombre').value.trim(),
    categoria: document.getElementById('pCategoria').value.trim() || 'General',
    precio_promedio_mercado: Number(document.getElementById('pPrecio').value),
    unidad_medida: document.getElementById('pUnidad').value.trim()
  };

  const url = id ? `${API_PRECIOS}/${id}` : API_PRECIOS;
  const method = id ? 'PUT' : 'POST';

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (res.ok) {
    mostrarToast(id ? 'Precio actualizado correctamente' : 'Precio registrado correctamente');
    resetPrecioForm();
    cargarPrecios();
  } else {
    mostrarToast('Error al guardar el precio');
  }
});

async function editarPrecio(id) {
  const res = await fetch(`${API_PRECIOS}/${id}`);
  const p = await res.json();
  precioId.value = p._id;
  document.getElementById('pNombre').value = p.nombre_producto;
  document.getElementById('pCategoria').value = p.categoria || '';
  document.getElementById('pPrecio').value = p.precio_promedio_mercado;
  document.getElementById('pUnidad').value = p.unidad_medida;
  document.getElementById('precioFormTitle').textContent = 'Editar Precio de Referencia';
  btnCancelarPrecio.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetPrecioForm() {
  precioForm.reset();
  precioId.value = '';
  document.getElementById('precioFormTitle').textContent = 'Registrar Precio de Referencia en Mercado';
  btnCancelarPrecio.classList.add('hidden');
}

btnCancelarPrecio.addEventListener('click', resetPrecioForm);

async function eliminarPrecio(id) {
  if (!confirm('¿Eliminar este precio de mercado?')) return;
  const res = await fetch(`${API_PRECIOS}/${id}`, { method: 'DELETE' });
  if (res.ok) {
    mostrarToast('Precio eliminado');
    cargarPrecios();
  }
}

// =========================================================================
// 2. GESTIÓN Y DEPURACIÓN DE COMPRAS PÚBLICAS
// =========================================================================
const compraForm = document.getElementById('compraForm');
const tablaCompras = document.getElementById('tablaCompras');

async function cargarCompras() {
  const res = await fetch(API_COMPRAS);
  const compras = await res.json();

  tablaCompras.innerHTML = compras.map(c => `
    <tr>
      <td><strong>${c.titulo_licitacion}</strong></td>
      <td>${c.dependencia}</td>
      <td>${formatMXN(c.monto_adjudicado)}</td>
      <td>${c.estado}</td>
      <td>
        <button class="btn btn-danger btn-sm" onclick="eliminarCompra('${c._id}')">Eliminar</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="5">No hay compras registradas.</td></tr>';
}

compraForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    titulo_licitacion: document.getElementById('cTitulo').value.trim(),
    dependencia: document.getElementById('cDependencia').value.trim(),
    descripcion_bienes: document.getElementById('cDescripcion').value.trim(),
    presupuesto_base: Number(document.getElementById('cPresupuesto').value),
    monto_adjudicado: Number(document.getElementById('cAdjudicado').value),
    estado: document.getElementById('cEstado').value
  };
  if (cPrecioRef.value) body.precioMercadoId = cPrecioRef.value;

  const res = await fetch(API_COMPRAS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (res.ok) {
    mostrarToast('Compra registrada correctamente');
    compraForm.reset();
    cargarCompras();
  } else {
    mostrarToast('Error al registrar la compra');
  }
});

async function eliminarCompra(id) {
  if (!confirm('¿Eliminar este contrato de la base de datos?')) return;
  const res = await fetch(`${API_COMPRAS}/${id}`, { method: 'DELETE' });
  if (res.ok) {
    mostrarToast('Contrato depurado correctamente');
    cargarCompras();
  }
}

// =========================================================================
// 3. SINCRONIZACIÓN MASIVA (JSON)
// =========================================================================
const syncInput = document.getElementById('syncJsonInput');

document.getElementById('btnCargarEjemplo').addEventListener('click', () => {
  const ejemplo = [
    {
      titulo_licitacion: "Laptop HP 15 pulgadas",
      dependencia: "Secretaría de Educación Jalisco",
      descripcion_bienes: "Adquisición de equipo de cómputo portátil para aulas administrativas",
      presupuesto_base: 18000,
      monto_adjudicado: 21500,
      estado: "Adjudicado"
    },
    {
      titulo_licitacion: "Silla Ergonómica de Oficina",
      dependencia: "Ayuntamiento de Zapopan",
      descripcion_bienes: "Mobiliario de oficina con soporte lumbar para atención ciudadana",
      presupuesto_base: 3200,
      monto_adjudicado: 2950,
      estado: "Adjudicado"
    },
    {
      titulo_licitacion: "Insumos de Curación Hospitalaria",
      dependencia: "Secretaría de Salud Jalisco",
      descripcion_bienes: "Paquete básico de material quirúrgico y gasas estériles",
      presupuesto_base: 50000,
      monto_adjudicado: 62000,
      estado: "En Evaluación"
    }
  ];
  syncInput.value = JSON.stringify(ejemplo, null, 2);
});

document.getElementById('btnSync').addEventListener('click', async () => {
  try {
    const datos = JSON.parse(syncInput.value);
    const res = await fetch(`${API_COMPRAS}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
    const data = await res.json();
    if (res.ok) {
      mostrarToast(data.mensaje);
      syncInput.value = '';
      cargarCompras();
    } else {
      mostrarToast(data.mensaje || 'Error en la sincronización');
    }
  } catch (err) {
    mostrarToast('El formato JSON no es válido');
  }
});

// Inicializar datos
cargarPrecios();
cargarCompras();