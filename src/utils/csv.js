/**
 * Generación de CSV compatible con Excel (BOM UTF-8 + CRLF + comillas escapadas).
 */
const BOM = '﻿';

function celda(valor) {
  if (valor === null || valor === undefined) return '';
  let s = valor instanceof Date ? valor.toISOString().slice(0, 10) : String(valor);
  // Previene inyección de fórmulas al abrir en Excel
  if (/^[=+\-@]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`;
  return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function generarCSV(columnas, filas) {
  const encabezado = columnas.map((c) => celda(c.titulo)).join(',');
  const cuerpo = filas.map((fila) => columnas.map((c) => celda(c.valor(fila))).join(','));
  return BOM + [encabezado, ...cuerpo].join('\r\n') + '\r\n';
}

module.exports = { generarCSV, celda, BOM };
