import { Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import type { OpcionPlazo } from '../models/fabricaCredito.models';
import { moneda } from '../configs/formatos';

interface Props {
  opciones: OpcionPlazo[];
  seleccionado?: number | null;
  onSeleccionar?: (plazo: number) => void;
}

/** Cuotas por plazo, igual que las columnas PVP_n / CUOTA_n de la lista de precios. */
const TablaOpciones = ({ opciones, seleccionado, onSeleccionar }: Props) => (
  <Table size="small">
    <TableHead>
      <TableRow>
        <TableCell>Plazo</TableCell>
        <TableCell align="right">PVP a plazo</TableCell>
        <TableCell align="right">Saldo a financiar</TableCell>
        <TableCell align="right">Cuota mensual</TableCell>
        <TableCell align="right">Total a pagar</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {opciones.map((o) => (
        <TableRow
          key={o.plazo}
          hover={!!onSeleccionar}
          selected={seleccionado === o.plazo}
          onClick={onSeleccionar ? () => onSeleccionar(o.plazo) : undefined}
          sx={{ cursor: onSeleccionar ? 'pointer' : 'default' }}
        >
          <TableCell>{o.plazo} meses</TableCell>
          <TableCell align="right">{moneda(o.totalCredito)}</TableCell>
          <TableCell align="right">{moneda(o.saldoFinanciar)}</TableCell>
          <TableCell align="right"><b>{moneda(o.cuota)}</b></TableCell>
          <TableCell align="right">{moneda(o.totalPagado)}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

export default TablaOpciones;
