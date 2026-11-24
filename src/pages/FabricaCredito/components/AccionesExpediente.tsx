import { useState } from 'react';
import {
  Alert,
  AlertTitle,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BlockIcon from '@mui/icons-material/Block';
import UndoIcon from '@mui/icons-material/Undo';
import type { ExpedienteFcr } from '../models/fabricaCredito.models';
import { anularExpediente, avanzarExpediente, devolverExpediente } from '../services/fabricaCredito.service';

interface Props {
  expediente: ExpedienteFcr;
  onCambio: (expediente: ExpedienteFcr) => void;
}

type Modo = 'avanzar' | 'devolver' | 'anular';

/** Botones para mover el expediente entre mesas + lo que falta para avanzar. */
const AccionesExpediente = ({ expediente, onCambio }: Props) => {
  const a = expediente.acciones;
  const [modo, setModo] = useState<Modo | null>(null);
  const [comentario, setComentario] = useState('');
  const [etapaId, setEtapaId] = useState<number | ''>('');
  const [procesando, setProcesando] = useState(false);

  if (expediente.etapa.esFinal || !a.puedeTrabajar) return null;

  const abrir = (m: Modo) => {
    setModo(m);
    setComentario('');
    setEtapaId(a.etapasDevolucion.length ? a.etapasDevolucion[a.etapasDevolucion.length - 1].id : '');
  };

  const exigeComentario = modo === 'devolver' || modo === 'anular';
  const valido = (!exigeComentario || comentario.trim().length > 0) && (modo !== 'devolver' || etapaId !== '');

  const ejecutar = async () => {
    if (!modo || !valido) return;
    try {
      setProcesando(true);
      const resultado =
        modo === 'avanzar'
          ? await avanzarExpediente(expediente.id, comentario.trim() || undefined)
          : modo === 'devolver'
            ? await devolverExpediente(expediente.id, Number(etapaId), comentario.trim())
            : await anularExpediente(expediente.id, comentario.trim());
      setModo(null);
      onCambio(resultado);
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setProcesando(false);
    }
  };

  const titulos: Record<Modo, string> = {
    avanzar: `Enviar a: ${a.siguienteEtapa ?? ''}`,
    devolver: 'Devolver a una mesa anterior',
    anular: 'Anular solicitud'
  };

  return (
    <>
      {a.pendientes.length > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          <AlertTitle>Para pasar a la siguiente mesa falta:</AlertTitle>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {a.pendientes.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Alert>
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="flex-end" mb={2}>
        {a.puedeAnular && (
          <Button color="error" startIcon={<BlockIcon />} onClick={() => abrir('anular')}>Anular</Button>
        )}
        {a.puedeDevolver && (
          <Button color="warning" variant="outlined" startIcon={<UndoIcon />} onClick={() => abrir('devolver')}>Devolver</Button>
        )}
        {a.siguienteEtapa && (
          <Button variant="contained" endIcon={<ArrowForwardIcon />} disabled={!a.puedeAvanzar} onClick={() => abrir('avanzar')}>
            Enviar a {a.siguienteEtapa}
          </Button>
        )}
      </Stack>

      <Dialog open={!!modo} onClose={() => setModo(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{modo ? titulos[modo] : ''}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            {modo === 'devolver' && (
              <TextField select size="small" label="Mesa destino" value={etapaId} onChange={(e) => setEtapaId(Number(e.target.value))}>
                {a.etapasDevolucion.map((e) => (
                  <MenuItem key={e.id} value={e.id}>{e.nombre}</MenuItem>
                ))}
              </TextField>
            )}
            <TextField multiline minRows={3} size="small" label={exigeComentario ? 'Motivo (obligatorio)' : 'Comentario (opcional)'}
              value={comentario} onChange={(e) => setComentario(e.target.value)} error={exigeComentario && !comentario.trim()} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModo(null)}>Cancelar</Button>
          <Button variant="contained" color={modo === 'anular' ? 'error' : 'primary'} onClick={ejecutar} disabled={!valido || procesando}>
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AccionesExpediente;
