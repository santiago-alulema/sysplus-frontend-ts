import { useEffect, useState, type ReactNode } from 'react';
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import type { AnalistaErp } from '../models/fabricaCredito.models';
import { obtenerAnalistas } from '../services/fabricaCredito.service';

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  /** Si se envía, cada fila muestra el botón "Asignar". */
  onElegir?: (analista: AnalistaErp) => void;
  accionExtra?: ReactNode;
}

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const hora = (v?: string | null) => (v ? v.substring(0, 5) : '—');

/** Analistas configurados en Openbravo (sscoa_usersfactoryassign) y su disponibilidad en este momento. */
const AnalistasDialog = ({ abierto, onCerrar, onElegir, accionExtra }: Props) => {
  const [analistas, setAnalistas] = useState<AnalistaErp[]>([]);

  useEffect(() => {
    if (abierto) obtenerAnalistas().then(setAnalistas).catch(() => {
    // Manejo del error
  });
  }, [abierto]);

  return (
    <Dialog open={abierto} onClose={onCerrar} maxWidth="md" fullWidth>
      <DialogTitle>Analistas de la fábrica</DialogTitle>
      <DialogContent>
        <Typography variant="caption" color="text.secondary" display="block" mb={1}>
          Configuración de Openbravo (sscoa_usersfactoryassign). Las solicitudes se reparten en rueda entre los analistas
          disponibles: trabajan hoy, están en horario y no están en su hora de almuerzo.
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Analista</TableCell>
              <TableCell>Horario</TableCell>
              <TableCell>Almuerzo</TableCell>
              <TableCell>Días</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Abiertos</TableCell>
              {onElegir && <TableCell />}
            </TableRow>
          </TableHead>
          <TableBody>
            {analistas.map((a) => (
              <TableRow key={a.adUserId}>
                <TableCell>{a.nombre ?? a.usuario}</TableCell>
                <TableCell>{hora(a.entrada)} – {hora(a.salida)}</TableCell>
                <TableCell>{hora(a.inicioAlmuerzo)} – {hora(a.finAlmuerzo)}</TableCell>
                <TableCell>{DIAS.filter((_, i) => a.dias[i]).join(' ')}</TableCell>
                <TableCell>
                  <Chip size="small" label={a.estado} color={a.disponible ? 'success' : 'default'} variant={a.disponible ? 'filled' : 'outlined'} />
                </TableCell>
                <TableCell align="center">{a.expedientesAbiertos}</TableCell>
                {onElegir && (
                  <TableCell align="right">
                    <Button size="small" onClick={() => onElegir(a)}>Asignar</Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
      <DialogActions>
        {accionExtra}
        <Button onClick={onCerrar}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
};

export default AnalistasDialog;
