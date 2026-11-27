import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import type { RequerimientoFcr } from '../models/fabricaCredito.models';
import { atenderRequerimiento, crearRequerimiento, obtenerRequerimientos } from '../services/fabricaCredito.service';
import { fechaHora } from '../configs/formatos';
import { ResultadoChip, Seccion } from './Comunes';

interface Props {
  expedienteId: string;
  editable: boolean;
  cerrado: boolean;
  onCambio?: () => void;
}

/** Hoja "4.1. HOJA REQUERIMIENTOS": pedidos de Riesgos / Crédito que bloquean el avance hasta ser atendidos. */
const RequerimientosPanel = ({ expedienteId, editable, cerrado, onCambio }: Props) => {
  const [lista, setLista] = useState<RequerimientoFcr[]>([]);
  const [nuevo, setNuevo] = useState<{ departamento: string; descripcion: string } | null>(null);
  const [atendiendo, setAtendiendo] = useState<{ req: RequerimientoFcr; estado: string; respuesta: string } | null>(null);

  const cargar = useCallback(() => {
    obtenerRequerimientos(expedienteId).then(setLista).catch(() => {
    // Manejo del error
  });
  }, [expedienteId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const crear = async () => {
    if (!nuevo?.descripcion.trim()) return;
    try {
      await crearRequerimiento(expedienteId, nuevo.departamento, nuevo.descripcion.trim());
      setNuevo(null);
      cargar();
      onCambio?.();
    } catch {
      // El interceptor ya mostró el error.
    }
  };

  const atender = async () => {
    if (!atendiendo?.respuesta.trim()) return;
    try {
      await atenderRequerimiento(expedienteId, atendiendo.req.id, atendiendo.estado, atendiendo.respuesta.trim());
      setAtendiendo(null);
      cargar();
      onCambio?.();
    } catch {
      // El interceptor ya mostró el error.
    }
  };

  return (
    <Seccion
      titulo="Hoja de requerimientos"
      accion={
        editable && (
          <Button size="small" startIcon={<AddIcon />} onClick={() => setNuevo({ departamento: 'CREDITO', descripcion: '' })}>
            Nuevo requerimiento
          </Button>
        )
      }
    >
      {lista.length === 0 ? (
        <Typography variant="body2" color="text.secondary">Sin requerimientos.</Typography>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Departamento</TableCell>
              <TableCell>Requerimiento</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Respuesta</TableCell>
              <TableCell align="right" />
            </TableRow>
          </TableHead>
          <TableBody>
            {lista.map((r) => (
              <TableRow key={r.id}>
                <TableCell>{r.departamento === 'RIESGOS' ? 'Riesgos' : 'Crédito'}</TableCell>
                <TableCell>
                  {r.descripcion}
                  <Typography variant="caption" color="text.secondary" display="block">
                    {r.usuarioCrea} · {fechaHora(r.fechaCreacion)}
                  </Typography>
                </TableCell>
                <TableCell><ResultadoChip valor={r.estado} /></TableCell>
                <TableCell>
                  {r.respuesta ?? '—'}
                  {r.usuarioAtiende && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      {r.usuarioAtiende} · {fechaHora(r.fechaAtiende)}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  {!cerrado && r.estado === 'PENDIENTE' && (
                    <Button size="small" onClick={() => setAtendiendo({ req: r, estado: 'ATENDIDO', respuesta: '' })}>Atender</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={!!nuevo} onClose={() => setNuevo(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Nuevo requerimiento</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField select size="small" label="Departamento" value={nuevo?.departamento ?? 'CREDITO'}
              onChange={(e) => setNuevo((n) => n && { ...n, departamento: e.target.value })}>
              <MenuItem value="RIESGOS">Departamento de Riesgos</MenuItem>
              <MenuItem value="CREDITO">Departamento de Crédito</MenuItem>
            </TextField>
            <TextField multiline minRows={3} size="small" label="Requerimiento" value={nuevo?.descripcion ?? ''}
              onChange={(e) => setNuevo((n) => n && { ...n, descripcion: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNuevo(null)}>Cancelar</Button>
          <Button variant="contained" onClick={crear} disabled={!nuevo?.descripcion.trim()}>Registrar</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!atendiendo} onClose={() => setAtendiendo(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Atender requerimiento</DialogTitle>
        <DialogContent>
          <Typography variant="body2" mb={2}>{atendiendo?.req.descripcion}</Typography>
          <Stack spacing={2}>
            <TextField select size="small" label="Estado" value={atendiendo?.estado ?? 'ATENDIDO'}
              onChange={(e) => setAtendiendo((a) => a && { ...a, estado: e.target.value })}>
              <MenuItem value="ATENDIDO">Atendido</MenuItem>
              <MenuItem value="ANULADO">Anulado</MenuItem>
            </TextField>
            <TextField multiline minRows={3} size="small" label="Respuesta / motivo" value={atendiendo?.respuesta ?? ''}
              onChange={(e) => setAtendiendo((a) => a && { ...a, respuesta: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAtendiendo(null)}>Cancelar</Button>
          <Button variant="contained" onClick={atender} disabled={!atendiendo?.respuesta.trim()}>Guardar</Button>
        </DialogActions>
      </Dialog>
    </Seccion>
  );
};

export default RequerimientosPanel;
