import { Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import type { HistorialFcr } from '../models/fabricaCredito.models';
import { etiqueta, fechaHora } from '../configs/formatos';

const HistorialPanel = ({ historial }: { historial: HistorialFcr[] }) =>
  historial.length === 0 ? (
    <Typography variant="body2" color="text.secondary">Sin movimientos.</Typography>
  ) : (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Fecha</TableCell>
          <TableCell>Acción</TableCell>
          <TableCell>De</TableCell>
          <TableCell>A</TableCell>
          <TableCell>Usuario</TableCell>
          <TableCell>Comentario</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {historial.map((h) => (
          <TableRow key={h.id}>
            <TableCell sx={{ whiteSpace: 'nowrap' }}>{fechaHora(h.fecha)}</TableCell>
            <TableCell>{etiqueta(h.accion)}</TableCell>
            <TableCell>{h.etapaAnterior ?? '—'}</TableCell>
            <TableCell>{h.etapaNueva}</TableCell>
            <TableCell>{h.usuario}</TableCell>
            <TableCell>{h.comentario ?? '—'}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

export default HistorialPanel;
