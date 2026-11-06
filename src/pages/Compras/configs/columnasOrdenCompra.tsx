import type { DataGridColumn } from '@/componentesCommons/DataGridCommon/CustomDataGridTs';
import type { OrdenCompraListado } from '../models/compras.models';
import { ETIQUETA_ESTADO, formatearFecha, formatearFechaCorta, formatearMoneda } from './formatos';

/**
 * Columnas para CustomDataGridTs.
 * vista = 'aprobador' muestra el solicitante; 'solicitante' muestra el aprobador;
 * 'contabilidad' muestra solicitante, contrato y datos de la factura.
 */
export const columnasOrdenCompra = (
  vista: 'aprobador' | 'solicitante' | 'contabilidad',
  mostrarResolucion = false
): readonly DataGridColumn<OrdenCompraListado>[] => {
  if (vista === 'contabilidad') return columnasContabilidad;

  const columnas: DataGridColumn<OrdenCompraListado>[] = [
    { name: 'numero', title: 'Número', width: '11%', dataType: 'text' },
    {
      name: 'fechaCreacion',
      title: 'Fecha',
      width: '11%',
      getCellValue: (row) => formatearFecha(row.fechaCreacion),
      sortComparer: compararFechas
    },
    vista === 'aprobador'
      ? {
          name: 'solicitante',
          title: 'Solicitante',
          width: '14%',
          getCellValue: (row) => row.solicitanteNombre || row.solicitanteUsuario
        }
      : {
          name: 'aprobador',
          title: 'Aprobador',
          width: '14%',
          getCellValue: (row) => row.aprobadorNombre || row.aprobadorUsuario
        },
    {
      name: 'proveedorNombre',
      title: 'Proveedor',
      width: mostrarResolucion ? '20%' : '27%',
      getCellValue: (row) =>
        row.proveedorRuc ? `${row.proveedorNombre} (${row.proveedorRuc})` : row.proveedorNombre
    },
    { name: 'tipoCompra', title: 'Tipo', width: '10%' },
    {
      name: 'monto',
      title: 'Monto',
      width: '10%',
      align: 'right',
      getCellValue: (row) => formatearMoneda(row.monto),
      sortComparer: compararMontos
    },
    {
      name: 'estado',
      title: 'Estado',
      width: '9%',
      getCellValue: (row) => ETIQUETA_ESTADO[row.estado] ?? row.estado
    }
  ];

  if (mostrarResolucion) {
    columnas.push({
      name: 'fechaResolucion',
      title: 'Resuelta',
      width: '11%',
      getCellValue: (row) => formatearFecha(row.fechaResolucion),
      sortComparer: compararFechas
    });
  }

  columnas.push({
    name: 'actions',
    title: 'Acciones',
    width: '8%',
    align: 'center',
    hiddenFilterColumn: true,
    sortingEnabled: false,
    getCellValue: (row) => row
  });

  return columnas;
};

const columnasContabilidad: readonly DataGridColumn<OrdenCompraListado>[] = [
  { name: 'numero', title: 'Orden', width: '10%', dataType: 'text' },
  {
    name: 'proveedorNombre',
    title: 'Proveedor',
    width: '17%',
    getCellValue: (row) => (row.proveedorRuc ? `${row.proveedorNombre} (${row.proveedorRuc})` : row.proveedorNombre)
  },
  { name: 'tipoCompra', title: 'Categoría', width: '9%' },
  {
    name: 'monto',
    title: 'Monto',
    width: '9%',
    align: 'right',
    getCellValue: (row) => formatearMoneda(row.monto),
    sortComparer: compararMontos
  },
  {
    name: 'solicitante',
    title: 'Solicitante',
    width: '11%',
    getCellValue: (row) => row.solicitanteNombre || row.solicitanteUsuario
  },
  { name: 'contratoNumero', title: 'Contrato', width: '9%', getCellValue: (row) => row.contratoNumero ?? '' },
  { name: 'estado', title: 'Estado', width: '10%', getCellValue: (row) => ETIQUETA_ESTADO[row.estado] ?? row.estado },
  { name: 'numeroFactura', title: 'Factura', width: '11%', getCellValue: (row) => row.numeroFactura ?? '' },
  {
    name: 'fechaFactura',
    title: 'Fecha factura',
    width: '8%',
    getCellValue: (row) => formatearFechaCorta(row.fechaFactura),
    sortComparer: (a, b) => String(a ?? '').split('/').reverse().join('').localeCompare(String(b ?? '').split('/').reverse().join(''))
  },
  {
    name: 'actions',
    title: 'Acciones',
    width: '6%',
    align: 'center',
    hiddenFilterColumn: true,
    sortingEnabled: false,
    getCellValue: (row) => row
  }
];

/** Ordena fechas mostradas como dd/mm/aaaa, hh:mm. */
function compararFechas(a: unknown, b: unknown) {
  return aMarcaTiempo(a) - aMarcaTiempo(b);
}

function aMarcaTiempo(valor: unknown) {
  const m = String(valor ?? '').match(/(\d{2})\/(\d{2})\/(\d{4}),?\s*(\d{1,2}):(\d{2})/);
  if (!m) return 0;
  const [, d, mes, a, h, min] = m;
  return Number(`${a}${mes}${d}${h.padStart(2, '0')}${min}`);
}

/** Ordena montos mostrados como $1.234,56. */
function compararMontos(a: unknown, b: unknown) {
  const n = (v: unknown) => Number(String(v ?? '').replace(/[^\d,-]/g, '').replace(',', '.')) || 0;
  return n(a) - n(b);
}
