const express = require('express');
const router = express.Router();
const Compras = require('../models/Compras_publicas');
const PrecioMercado = require('../models/Precio_mercado');

// 1. Búsqueda y filtrado de compras públicas (ej. /api/compras_publicas?buscar=laptop&estado=Adjudicado)
router.get('/', async (req, res) => {
    try {
        const { buscar, dependencia, estado } = req.query;
        const filtro = {};

        if (buscar) {
            filtro.$or = [
                { titulo_licitacion: { $regex: buscar, $options: 'i' } },
                { descripcion_bienes: { $regex: buscar, $options: 'i' } }
            ];
        }
        if (dependencia) filtro.dependencia = { $regex: dependencia, $options: 'i' };
        if (estado) filtro.estado = estado;

        const compras = await Compras.find(filtro).populate('precioMercadoId');
        res.json(compras);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener las compras' });
    }
});

// 2. Generación y descarga de archivo CSV con el listado de contratos
router.get('/exportar/csv', async (req, res) => {
    try {
        const compras = await Compras.find();
        let csv = 'Titulo,Dependencia,Presupuesto Base,Monto Adjudicado,Estado,Fecha\n';

        compras.forEach(c => {
            const fecha = c.fecha_publicacion ? new Date(c.fecha_publicacion).toISOString().split('T')[0] : '';
            csv += `"${c.titulo_licitacion}","${c.dependencia}",${c.presupuesto_base},${c.monto_adjudicado},"${c.estado}","${fecha}"\n`;
        });

        res.header('Content-Type', 'text/csv');
        res.attachment('contratos_jalisco.csv');
        res.send(csv);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al generar el archivo CSV' });
    }
});

// 3. Sincronización masiva con datos del gobierno (Admin)
router.post('/sync', async (req, res) => {
    try {
        const datos = req.body; // Espera un arreglo de contratos en JSON
        if (!Array.isArray(datos)) {
            return res.status(400).json({ mensaje: 'Se esperaba un arreglo de contratos' });
        }
        const insertados = await Compras.insertMany(datos);
        res.status(201).json({ mensaje: `${insertados.length} contratos sincronizados correctamente` });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al sincronizar datos', error: error.message });
    }
});

// 4. Consulta de sobrecosto individual (Compara licitación vs mercado)
router.get('/:id/comparar', async (req, res) => {
    try {
        const compra = await Compras.findById(req.params.id).populate('precioMercadoId');
        if (!compra) return res.status(404).json({ mensaje: 'Compra no encontrada' });

        // Si no tiene referencia directa, intenta buscar por nombre similar en PrecioMercado
        let precioRef = compra.precioMercadoId;
        if (!precioRef) {
            precioRef = await PrecioMercado.findOne({
                nombre_producto: { $regex: compra.titulo_licitacion, $options: 'i' }
            });
        }

        if (!precioRef) {
            return res.status(404).json({
                compra,
                mensaje: 'No se encontró un precio de mercado de referencia para comparar'
            });
        }

        const precioGobierno = compra.monto_adjudicado;
        const precioMercado = precioRef.precio_promedio_mercado;
        const diferencia = precioGobierno - precioMercado;
        const porcentajeSobreprecio = ((diferencia / precioMercado) * 100).toFixed(2);

        // Semáforo de alerta visual para el frontend
        let nivelAlerta = 'normal';
        if (porcentajeSobreprecio > 30) nivelAlerta = 'rojo';
        else if (porcentajeSobreprecio > 15) nivelAlerta = 'amarillo';

        res.json({
            compra,
            precio_mercado: precioMercado,
            diferencia,
            porcentaje_sobreprecio: Number(porcentajeSobreprecio),
            alerta: nivelAlerta
        });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al realizar la comparación' });
    }
});

// CRUD básico restante
router.get('/:id', async (req, res) => {
    try {
        const compra = await Compras.findById(req.params.id).populate('precioMercadoId');
        if (!compra) return res.status(404).json({ mensaje: 'Compra no encontrada' });
        res.json(compra);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener la compra' });
    }
});

router.post('/', async (req, res) => {
    try {
        const nuevaCompra = new Compras(req.body);
        await nuevaCompra.save();
        res.status(201).json({ mensaje: 'Compra registrada correctamente', compra: nuevaCompra });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al guardar la compra', error: error.message });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const compra = await Compras.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!compra) return res.status(404).json({ mensaje: 'Compra no encontrada' });
        res.json({ mensaje: 'Compra actualizada correctamente', compra });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al actualizar la compra' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const compra = await Compras.findByIdAndDelete(req.params.id);
        if (!compra) return res.status(404).json({ mensaje: 'Compra no encontrada' });
        res.json({ mensaje: 'Compra eliminada correctamente' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar la compra' });
    }
});

module.exports = router;