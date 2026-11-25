/**
 * npm run seed  -> carga datos DE DEMOSTRACIÓN (origen "seed") para probar el sistema.
 * Los precios son valores de referencia aproximados para la práctica escolar;
 * el administrador debe actualizarlos con cotizaciones reales desde el panel.
 * Usa:  npm run seed -- --limpiar   para borrar antes los registros con origen "seed".
 */
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const conectarDB = require('../../Config/db');
const { inicializarSistema } = require('./bootstrap');
const PrecioMercado = require('../models/PrecioMercado');
const CompraPublica = require('../models/CompraPublica');
const Usuario = require('../models/Usuario');

const PRECIOS = [
  { nombre_producto: 'Laptop 15 pulgadas Core i5 16GB', categoria: 'Tecnología', precio_promedio_mercado: 14500, unidad_medida: 'Pieza' },
  { nombre_producto: 'Proyector multimedia 3500 lúmenes', categoria: 'Tecnología', precio_promedio_mercado: 9800, unidad_medida: 'Pieza' },
  { nombre_producto: 'Impresora multifuncional láser', categoria: 'Tecnología', precio_promedio_mercado: 6200, unidad_medida: 'Pieza' },
  { nombre_producto: 'Silla secretarial ergonómica', categoria: 'Mobiliario', precio_promedio_mercado: 2300, unidad_medida: 'Pieza' },
  { nombre_producto: 'Escritorio ejecutivo', categoria: 'Mobiliario', precio_promedio_mercado: 4800, unidad_medida: 'Pieza' },
  { nombre_producto: 'Paracetamol 500 mg caja 10 tabletas', categoria: 'Salud', precio_promedio_mercado: 35, unidad_medida: 'Caja' },
  { nombre_producto: 'Cubrebocas tricapa caja 50', categoria: 'Salud', precio_promedio_mercado: 120, unidad_medida: 'Caja' },
  { nombre_producto: 'Uniforme escolar completo', categoria: 'Educación', precio_promedio_mercado: 650, unidad_medida: 'Juego' },
  { nombre_producto: 'Tóner HP 85A', categoria: 'Papelería', precio_promedio_mercado: 1350, unidad_medida: 'Pieza' },
  { nombre_producto: 'Papel bond carta caja 5000 hojas', categoria: 'Papelería', precio_promedio_mercado: 950, unidad_medida: 'Caja' },
  { nombre_producto: 'Llanta 205/55 R16', categoria: 'Vehículos', precio_promedio_mercado: 1900, unidad_medida: 'Pieza' },
  { nombre_producto: 'Pintura vinílica cubeta 19 litros', categoria: 'Obra', precio_promedio_mercado: 1650, unidad_medida: 'Cubeta' }
];

// [titulo, dependencia, descripcion, cantidad, presupuesto, adjudicado, estado, dias atrás]
const COMPRAS = [
  ['Adquisición de laptop 15 pulgadas Core i5 para planteles', 'Secretaría de Educación Jalisco', 'Equipo de cómputo portátil para docentes', 120, 1800000, 2436000, 'Adjudicado', 12],
  ['Compra de proyector multimedia para aulas', 'Secretaría de Educación Jalisco', 'Proyectores para salones de secundaria', 40, 420000, 451000, 'Adjudicado', 25],
  ['Suministro de paracetamol 500 mg', 'Secretaría de Salud Jalisco', 'Medicamento para centros de salud', 20000, 800000, 1092000, 'Adjudicado', 8],
  ['Cubrebocas tricapa para hospitales', 'O.P.D. Servicios de Salud Jalisco', 'Insumos de protección', 3000, 390000, 372000, 'Adjudicado', 40],
  ['Silla secretarial ergonómica para oficinas', 'Secretaría de Administración', 'Mobiliario de oficina', 150, 360000, 412500, 'Adjudicado', 18],
  ['Uniforme escolar completo para primarias', 'Secretaría del Sistema de Asistencia Social', 'Programa de apoyo escolar', 5000, 3500000, 4875000, 'Adjudicado', 60],
  ['Tóner HP 85A para impresoras', 'Fiscalía del Estado de Jalisco', 'Consumibles de impresión', 300, 420000, 409500, 'Adjudicado', 33],
  ['Llanta 205/55 R16 para parque vehicular', 'Secretaría de Seguridad', 'Refacciones para patrullas', 800, 1600000, 2240000, 'En Evaluación', 5],
  ['Servicio de mantenimiento de áreas verdes', 'Gobierno Municipal de Zapopan', 'Mantenimiento anual de parques', 1, 2500000, 2690000, 'Vigente', 3],
  ['Pintura vinílica cubeta 19 litros para escuelas', 'Instituto de la Infraestructura Física Educativa de Jalisco', 'Rehabilitación de planteles', 900, 1500000, 1530000, 'Adjudicado', 47]
];

(async () => {
  try {
    await conectarDB();
    await inicializarSistema();
    if (process.argv.includes('--limpiar')) {
      const r = await CompraPublica.deleteMany({ origen: 'seed' });
      console.log(`Eliminadas ${r.deletedCount} compras de demostración previas.`);
    }
    const admin = await Usuario.findOne({ rol: 'administrador' });

    let nuevosPrecios = 0;
    for (const p of PRECIOS) {
      const existe = await PrecioMercado.exists({ nombre_producto: p.nombre_producto });
      if (!existe) { await PrecioMercado.create(p); nuevosPrecios++; }
    }

    let nuevasCompras = 0;
    for (const [i, c] of COMPRAS.entries()) {
      const id_externo = `seed:${i + 1}`;
      if (await CompraPublica.exists({ id_externo })) continue;
      await CompraPublica.create({
        id_externo,
        folio: `LPL-DEMO-${String(i + 1).padStart(3, '0')}/2026`,
        titulo_licitacion: c[0], dependencia: c[1], descripcion_bienes: c[2], cantidad: c[3],
        presupuesto_base: c[4], monto_adjudicado: c[5], estado: c[6],
        fecha_publicacion: new Date(Date.now() - c[7] * 86400000),
        usuario_id: admin ? admin._id : null, origen: 'seed'
      });
      nuevasCompras++;
    }
    const { revincularPorNombre } = require('../services/importacion.service');
    const v = await revincularPorNombre();
    console.log(`Seed listo: ${nuevosPrecios} precios y ${nuevasCompras} compras de demostración. ${v.vinculadas} compras vinculadas por nombre.`);
  } catch (err) {
    console.error('Error en el seed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
